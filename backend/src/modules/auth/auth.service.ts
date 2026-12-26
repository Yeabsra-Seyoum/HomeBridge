import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { PrismaService } from '../../database/prisma.service';
import { VerificationState } from '../../generated/prisma/client';
import {
  LoginDto,
  LogoutDto,
  RefreshTokenDto,
  RegisterAgentDto,
  RegisterBuyerDto,
  RegisterCompanyDto,
} from './dto';
import { IncomingFile, MediaService } from '../media/media.service';
import { LoginAttemptsService } from './login-attempts.service';
import { TokenRevocationService } from './token-revocation.service';

const BCRYPT_SALT_ROUNDS = 12;

interface RefreshJwtPayload {
  sub: string;
  email: string;
  role: Role;
  companyId?: string;
  jti?: string;
  type?: 'access' | 'refresh';
  exp?: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly tokenRevocationService: TokenRevocationService,
    private readonly loginAttemptsService: LoginAttemptsService,
    private readonly mediaService: MediaService,
  ) {}

  async registerBuyer(dto: RegisterBuyerDto) {
    const email = this.normalizeEmail(dto.email);
    await this.ensureEmailAvailable(email);

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          fullName: dto.fullName.trim(),
          phone: dto.phone?.trim(),
          role: Role.BUYER,
        },
      });

      const tokens = await this.generateTokens({
        id: user.id,
        email: user.email,
        role: user.role as Role,
      });

      return {
        user: this.sanitizeUser(user),
        ...tokens,
      };
    } catch (error) {
      this.handlePrismaConflict(error);
      throw error;
    }
  }

  async registerAgent(dto: RegisterAgentDto) {
    const email = this.normalizeEmail(dto.email);
    await this.ensureEmailAvailable(email);

    const company = await this.prisma.company.findUnique({
      where: { id: dto.companyId },
      select: { id: true, legalName: true, verificationState: true },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    if (company.verificationState !== VerificationState.APPROVED) {
      throw new BadRequestException(
        'Agents can only register under an approved company',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        return tx.user.create({
          data: {
            email,
            passwordHash,
            fullName: dto.fullName.trim(),
            phone: dto.phone.trim(),
            role: Role.AGENT,
            agent: {
              create: {
                companyId: dto.companyId,
              },
            },
          },
          include: {
            agent: {
              include: {
                company: {
                  select: {
                    id: true,
                    legalName: true,
                    verificationState: true,
                  },
                },
              },
            },
          },
        });
      });

      const tokens = await this.generateTokens({
        id: user.id,
        email: user.email,
        role: user.role as Role,
        companyId: dto.companyId,
      });

      return {
        user: this.sanitizeUser(user),
        ...tokens,
      };
    } catch (error) {
      this.handlePrismaConflict(error);
      throw error;
    }
  }

  /** The proof document is part of registration (FR-006). */
  async registerCompany(
    dto: RegisterCompanyDto,
    proofDocument: IncomingFile | undefined,
  ) {
    const proof = this.mediaService.checkProofDocument(proofDocument);
    const email = this.normalizeEmail(dto.email);
    await this.ensureEmailAvailable(email);

    const existingReg = await this.prisma.company.findUnique({
      where: { registrationNumber: dto.registrationNumber.trim() },
      select: { id: true },
    });

    if (existingReg) {
      throw new ConflictException(
        'Company registration number is already registered',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    // Stored first: a company must never exist without its document
    const userId = randomUUID();
    const asset = await this.mediaService.storeProofDocument(userId, proof);

    const user = await this.prisma
      .$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            id: userId,
            email,
            passwordHash,
            fullName: dto.fullName.trim(),
            phone: dto.phone.trim(),
            role: Role.COMPANY,
            company: {
              create: {
                legalName: dto.legalName.trim(),
                registrationNumber: dto.registrationNumber.trim(),
                address: dto.address.trim(),
                contactEmail: dto.contactEmail
                  ? this.normalizeEmail(dto.contactEmail)
                  : email,
                contactPhone: (dto.contactPhone ?? dto.phone).trim(),
                proofDocumentRef: asset.id,
              },
            },
          },
          include: {
            company: true,
          },
        });
        await tx.mediaAsset.create({ data: asset });
        return created;
      })
      .catch(async (error: unknown) => {
        await this.mediaService.discardProofDocument(asset);
        this.handlePrismaConflict(error);
        throw error;
      });

    const tokens = await this.generateTokens({
      id: user.id,
      email: user.email,
      role: user.role as Role,
      companyId: user.company?.id,
    });

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    const email = this.normalizeEmail(dto.email);
    // Counted for unknown emails too, so a 429 doesn't reveal an account
    this.loginAttemptsService.register(email);

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        buyerPreference: true,
        company: true,
        agent: {
          include: {
            company: {
              select: {
                id: true,
                legalName: true,
                verificationState: true,
              },
            },
          },
        },
      },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.deletedAt) {
      throw new UnauthorizedException('This account has been deactivated');
    }
    this.loginAttemptsService.clear(email);

    const companyId = user.company?.id ?? user.agent?.companyId;
    const tokens = await this.generateTokens({
      id: user.id,
      email: user.email,
      role: user.role as Role,
      companyId,
    });

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refreshToken(dto: RefreshTokenDto) {
    let payload: RefreshJwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<RefreshJwtPayload>(
        dto.refreshToken,
        {
          secret: this.configService.get<string>('auth.jwtRefreshSecret'),
        },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (!payload?.sub || payload.type !== 'refresh' || !payload.jti) {
      throw new UnauthorizedException('Invalid refresh token payload');
    }

    if (this.tokenRevocationService.isRevoked(payload.jti)) {
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        company: { select: { id: true } },
        agent: { select: { companyId: true } },
      },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedException('User account no longer exists');
    }

    // Rotate refresh token: invalidate the used refresh JTI immediately
    const expiresAtMs = payload.exp ? payload.exp * 1000 : undefined;
    this.tokenRevocationService.revoke(payload.jti, expiresAtMs);

    return this.generateTokens({
      id: user.id,
      email: user.email,
      role: user.role as Role,
      companyId: user.company?.id ?? user.agent?.companyId,
    });
  }

  async getProfile(activeUser: ActiveUserData) {
    const user = await this.prisma.user.findUnique({
      where: { id: activeUser.id },
      include: {
        buyerPreference: true,
        company: true,
        agent: {
          include: {
            company: {
              select: {
                id: true,
                legalName: true,
                verificationState: true,
              },
            },
          },
        },
      },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedException('User account no longer exists');
    }

    return this.sanitizeUser(user);
  }

  async logout(activeUser: ActiveUserData, dto: LogoutDto) {
    if (activeUser.jti) {
      this.tokenRevocationService.revoke(
        activeUser.jti,
        Date.now() + 24 * 60 * 60 * 1000,
      );
    }

    if (dto?.refreshToken) {
      try {
        const payload = await this.jwtService.verifyAsync<RefreshJwtPayload>(
          dto.refreshToken,
          {
            secret: this.configService.get<string>('auth.jwtRefreshSecret'),
          },
        );
        if (payload?.sub === activeUser.id && payload.jti) {
          const expiresAtMs = payload.exp ? payload.exp * 1000 : undefined;
          this.tokenRevocationService.revoke(payload.jti, expiresAtMs);
        }
      } catch {
        // Ignore expired or invalid refresh token on logout; access session is already invalidated
      }
    }

    return { loggedOut: true };
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private async ensureEmailAvailable(email: string): Promise<void> {
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Email is already registered');
    }
  }

  private handlePrismaConflict(error: unknown): void {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002'
    ) {
      throw new ConflictException(
        'An account or company with these details already exists',
      );
    }
  }

  private sanitizeUser<
    T extends {
      id: string;
      email: string;
      fullName: string;
      phone: string | null;
      role: string;
      passwordHash?: string;
      createdAt: Date;
      updatedAt: Date;
      buyerPreference?: unknown;
      company?: { id: string } | null;
      agent?: { companyId: string } | null;
    },
  >(
    user: T,
  ): Omit<T, 'passwordHash' | 'buyerPreference' | 'company' | 'agent'> & {
    companyId?: string;
    buyerPreference?: Exclude<T['buyerPreference'], null | undefined>;
    agent?: Exclude<T['agent'], null | undefined>;
    company?: Exclude<T['company'], null | undefined>;
  } {
    const { buyerPreference, company, agent, ...rest } = user;
    delete (rest as { passwordHash?: string }).passwordHash;

    const companyId = company?.id ?? agent?.companyId;

    return {
      ...(rest as Omit<
        T,
        'passwordHash' | 'buyerPreference' | 'company' | 'agent'
      >),
      ...(companyId ? { companyId } : {}),
      ...(buyerPreference
        ? {
            buyerPreference: buyerPreference as Exclude<
              T['buyerPreference'],
              null | undefined
            >,
          }
        : {}),
      ...(agent
        ? { agent: agent as Exclude<T['agent'], null | undefined> }
        : {}),
      ...(company
        ? { company: company as Exclude<T['company'], null | undefined> }
        : {}),
    };
  }

  private async generateTokens(user: {
    id: string;
    email: string;
    role: Role;
    companyId?: string;
  }) {
    const basePayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      ...(user.companyId ? { companyId: user.companyId } : {}),
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...basePayload, type: 'access', jti: randomUUID() },
        {
          secret: this.configService.get<string>('auth.jwtSecret'),
          expiresIn: this.configService.get<string>('auth.jwtExpiresIn', '1d'),
        },
      ),
      this.jwtService.signAsync(
        { ...basePayload, type: 'refresh', jti: randomUUID() },
        {
          secret: this.configService.get<string>('auth.jwtRefreshSecret'),
          expiresIn: this.configService.get<string>(
            'auth.jwtRefreshExpiresIn',
            '7d',
          ),
        },
      ),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
    };
  }
}
