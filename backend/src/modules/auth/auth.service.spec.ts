import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '../../common/enums/role.enum';
import { PrismaService } from '../../database/prisma.service';
import { AuthService } from './auth.service';
import { MediaService } from '../media/media.service';
import { LoginAttemptsService } from './login-attempts.service';
import { TokenRevocationService } from './token-revocation.service';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;
  let tokenRevocationService: TokenRevocationService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    company: {
      findUnique: jest.fn(),
    },
    mediaAsset: { create: jest.fn() },
    $transaction: jest.fn(),
  };
  const mediaService = {
    checkProofDocument: jest.fn(),
    storeProofDocument: jest.fn(),
    discardProofDocument: jest.fn(),
  };
  const proofFile = {
    originalname: 'license.pdf',
    size: 9,
    buffer: Buffer.from('%PDF-1.7\n'),
  };

  const mockConfig = {
    get: jest.fn((key: string, defaultValue?: string) => {
      const values: Record<string, unknown> = {
        'auth.login': { maxFailures: 5, windowMs: 600_000, lockMs: 300_000 },
        'auth.jwtSecret': 'test-access-secret',
        'auth.jwtExpiresIn': '1d',
        'auth.jwtRefreshSecret': 'test-refresh-secret',
        'auth.jwtRefreshExpiresIn': '7d',
      };
      return values[key] ?? defaultValue;
    }),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jwtService = new JwtService();
    tokenRevocationService = new TokenRevocationService();
    service = new AuthService(
      mockPrisma as unknown as PrismaService,
      jwtService,
      mockConfig as unknown as ConfigService,
      tokenRevocationService,
      new LoginAttemptsService(mockConfig as unknown as ConfigService),
      mediaService as unknown as MediaService,
    );
    mediaService.checkProofDocument.mockReturnValue({
      file: proofFile,
      mimeType: 'application/pdf',
    });
    mediaService.storeProofDocument.mockResolvedValue({ id: 'asset-1' });
    mockPrisma.$transaction.mockImplementation(
      (callback: (tx: typeof mockPrisma) => Promise<unknown>) =>
        callback(mockPrisma),
    );
  });

  describe('registerBuyer', () => {
    it('hashes password, creates BUYER user, and returns sanitized user with tokens', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockImplementation(
        async ({ data }: { data: Record<string, unknown> }) => ({
          id: 'user-buyer-1',
          ...data,
          phone: data.phone ?? null,
          createdAt: new Date('2026-12-01T00:00:00Z'),
          updatedAt: new Date('2026-12-01T00:00:00Z'),
        }),
      );

      const result = await service.registerBuyer({
        fullName: 'Abebe Bikila',
        email: 'Abebe@HomeBridge.ET',
        password: 'StrongPassword123!',
        phone: '+251911223344',
      });

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'abebe@homebridge.et' },
        select: { id: true },
      });

      const createArg = mockPrisma.user.create.mock.calls[0][0].data;
      expect(createArg.role).toBe(Role.BUYER);
      expect(createArg.email).toBe('abebe@homebridge.et');
      expect(createArg.passwordHash).not.toBe('StrongPassword123!');
      expect(
        await bcrypt.compare('StrongPassword123!', createArg.passwordHash),
      ).toBe(true);

      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.user.role).toBe(Role.BUYER);
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.tokenType).toBe('Bearer');
    });

    it('throws ConflictException when email already exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'existing-id' });

      await expect(
        service.registerBuyer({
          fullName: 'Duplicate User',
          email: 'dup@homebridge.et',
          password: 'StrongPassword123!',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('registerAgent', () => {
    it('throws NotFoundException when companyId does not exist', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.company.findUnique.mockResolvedValue(null);

      await expect(
        service.registerAgent({
          fullName: 'Agent One',
          email: 'agent@homebridge.et',
          password: 'StrongPassword123!',
          phone: '+251911000000',
          companyId: '550e8400-e29b-41d4-a716-446655440000',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when companyId is not APPROVED', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.company.findUnique.mockResolvedValue({
        id: '550e8400-e29b-41d4-a716-446655440000',
        legalName: 'Pending Prime',
        verificationState: 'PENDING',
      });

      await expect(
        service.registerAgent({
          fullName: 'Agent One',
          email: 'agent@homebridge.et',
          password: 'StrongPassword123!',
          phone: '+251911000000',
          companyId: '550e8400-e29b-41d4-a716-446655440000',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates AGENT user + Agent profile with companyId and returns tokens', async () => {
      const companyId = '550e8400-e29b-41d4-a716-446655440000';
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.company.findUnique.mockResolvedValue({
        id: companyId,
        legalName: 'Addis Prime',
        verificationState: 'APPROVED',
      });
      mockPrisma.user.create.mockResolvedValue({
        id: 'user-agent-1',
        email: 'agent@homebridge.et',
        passwordHash: 'hashed',
        fullName: 'Agent One',
        phone: '+251911000000',
        role: Role.AGENT,
        createdAt: new Date(),
        updatedAt: new Date(),
        agent: {
          id: 'agent-1',
          userId: 'user-agent-1',
          companyId,
          verificationState: 'PENDING',
          company: {
            id: companyId,
            legalName: 'Addis Prime',
            verificationState: 'APPROVED',
          },
        },
      });

      const result = await service.registerAgent({
        fullName: 'Agent One',
        email: 'agent@homebridge.et',
        password: 'StrongPassword123!',
        phone: '+251911000000',
        companyId,
      });

      expect(result.user.role).toBe(Role.AGENT);
      expect(result.user.companyId).toBe(companyId);
      expect(result.user.agent?.verificationState).toBe('PENDING');
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.accessToken).toBeDefined();
    });
  });

  describe('registerCompany', () => {
    const dto = {
      fullName: 'Owner',
      email: 'owner@agency.et',
      password: 'StrongPassword123!',
      phone: '+251911111111',
      legalName: 'Agency PLC',
      registrationNumber: 'TIN-123',
      address: 'Bole, Addis Ababa',
    };

    beforeEach(() => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.company.findUnique.mockResolvedValue(null);
    });

    it('refuses registration without a valid proof document (FR-006)', async () => {
      mediaService.checkProofDocument.mockImplementation(() => {
        throw new BadRequestException('proofDocument is required');
      });

      await expect(service.registerCompany(dto, undefined)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException when registrationNumber already exists', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({ id: 'company-1' });

      await expect(service.registerCompany(dto, proofFile)).rejects.toThrow(
        ConflictException,
      );
      expect(mediaService.storeProofDocument).not.toHaveBeenCalled();
    });

    it('creates the company together with its proof document', async () => {
      mockPrisma.user.create.mockImplementation(
        async ({ data }: { data: Record<string, any> }) => ({
          ...data,
          company: {
            id: 'company-1',
            verificationState: 'PENDING',
            ...data.company.create,
          },
        }),
      );

      const result = await service.registerCompany(dto, proofFile);

      const { data } = mockPrisma.user.create.mock.calls[0][0];
      expect(mediaService.storeProofDocument.mock.calls[0][0]).toBe(data.id);
      expect(data.company.create.proofDocumentRef).toBe('asset-1');
      expect(mockPrisma.mediaAsset.create).toHaveBeenCalledWith({
        data: { id: 'asset-1' },
      });
      expect(result.user.role).toBe(Role.COMPANY);
      expect(result.user.companyId).toBe('company-1');
      expect(result.user.company?.verificationState).toBe('PENDING');
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(mediaService.discardProofDocument).not.toHaveBeenCalled();
    });

    it('removes the stored document when the account cannot be created', async () => {
      mockPrisma.user.create.mockRejectedValue(new Error('db down'));

      await expect(service.registerCompany(dto, proofFile)).rejects.toThrow(
        'db down',
      );
      expect(mediaService.discardProofDocument).toHaveBeenCalledWith({
        id: 'asset-1',
      });
    });
  });

  describe('login, refreshToken, getProfile, and logout', () => {
    it('rejects invalid credentials and succeeds with valid password', async () => {
      const passwordHash = await bcrypt.hash('StrongPassword123!', 4);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'buyer@homebridge.et',
        passwordHash,
        fullName: 'Buyer One',
        phone: null,
        role: Role.BUYER,
        createdAt: new Date(),
        updatedAt: new Date(),
        buyerPreference: null,
        company: null,
        agent: null,
      });

      await expect(
        service.login({
          email: 'buyer@homebridge.et',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedException);

      const loginResult = await service.login({
        email: 'buyer@homebridge.et',
        password: 'StrongPassword123!',
      });
      expect(loginResult.user).not.toHaveProperty('passwordHash');
      expect(loginResult.accessToken).toBeDefined();
      expect(loginResult.refreshToken).toBeDefined();
    });

    it('rejects login for a deactivated account', async () => {
      const passwordHash = await bcrypt.hash('StrongPassword123!', 4);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'buyer@homebridge.et',
        passwordHash,
        fullName: 'Buyer One',
        phone: null,
        role: Role.BUYER,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: new Date(),
        buyerPreference: null,
        company: null,
        agent: null,
      });

      await expect(
        service.login({
          email: 'buyer@homebridge.et',
          password: 'StrongPassword123!',
        }),
      ).rejects.toThrow('This account has been deactivated');
    });

    it('rotates refresh tokens and rejects reuse of old refresh token', async () => {
      const passwordHash = await bcrypt.hash('StrongPassword123!', 4);
      const userRecord = {
        id: 'user-1',
        email: 'buyer@homebridge.et',
        passwordHash,
        fullName: 'Buyer One',
        phone: null,
        role: Role.BUYER,
        createdAt: new Date(),
        updatedAt: new Date(),
        buyerPreference: null,
        company: null,
        agent: null,
      };
      mockPrisma.user.findUnique.mockResolvedValue(userRecord);

      const loginResult = await service.login({
        email: 'buyer@homebridge.et',
        password: 'StrongPassword123!',
      });

      const rotated = await service.refreshToken({
        refreshToken: loginResult.refreshToken,
      });

      expect(rotated.accessToken).toBeDefined();
      expect(rotated.refreshToken).toBeDefined();
      expect(rotated.refreshToken).not.toBe(loginResult.refreshToken);

      await expect(
        service.refreshToken({ refreshToken: loginResult.refreshToken }),
      ).rejects.toThrow(UnauthorizedException);

      // Access token cannot be used as refresh token
      await expect(
        service.refreshToken({ refreshToken: loginResult.accessToken }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('revokes session and refresh token on logout', async () => {
      const passwordHash = await bcrypt.hash('StrongPassword123!', 4);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'buyer@homebridge.et',
        passwordHash,
        fullName: 'Buyer One',
        phone: null,
        role: Role.BUYER,
        createdAt: new Date(),
        updatedAt: new Date(),
        buyerPreference: null,
        company: null,
        agent: null,
      });

      const loginResult = await service.login({
        email: 'buyer@homebridge.et',
        password: 'StrongPassword123!',
      });

      const accessPayload = await jwtService.verifyAsync<{ jti: string }>(
        loginResult.accessToken,
        { secret: 'test-access-secret' },
      );

      const logoutResult = await service.logout(
        {
          id: 'user-1',
          email: 'buyer@homebridge.et',
          role: Role.BUYER,
          jti: accessPayload.jti,
        },
        { refreshToken: loginResult.refreshToken },
      );

      expect(logoutResult).toEqual({ loggedOut: true });
      expect(tokenRevocationService.isRevoked(accessPayload.jti)).toBe(true);

      await expect(
        service.refreshToken({ refreshToken: loginResult.refreshToken }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('returns sanitized profile with nested role record on getProfile', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'buyer@homebridge.et',
        passwordHash: 'secret-hash',
        fullName: 'Buyer One',
        phone: '+251900000000',
        role: Role.BUYER,
        createdAt: new Date(),
        updatedAt: new Date(),
        buyerPreference: {
          id: 'pref-1',
          buyerId: 'user-1',
          locations: ['Bole'],
        },
        company: null,
        agent: null,
      });

      const profile = await service.getProfile({
        id: 'user-1',
        email: 'buyer@homebridge.et',
        role: Role.BUYER,
      });

      expect(profile).not.toHaveProperty('passwordHash');
      expect(profile.buyerPreference).toEqual({
        id: 'pref-1',
        buyerId: 'user-1',
        locations: ['Bole'],
      });
    });
  });
});
