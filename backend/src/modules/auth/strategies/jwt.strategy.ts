import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ActiveUserData } from '../../../common/interfaces';
import { Role } from '../../../common/enums/role.enum';
import { PrismaService } from '../../../database/prisma.service';
import { TokenRevocationService } from '../token-revocation.service';

interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  companyId?: string;
  jti?: string;
  type?: 'access' | 'refresh';
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly tokenRevocationService: TokenRevocationService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>(
        'auth.jwtSecret',
        'default-jwt-secret-key',
      ),
    });
  }

  async validate(payload: JwtPayload): Promise<ActiveUserData> {
    if (!payload || !payload.sub || payload.type === 'refresh') {
      throw new UnauthorizedException('Invalid token payload');
    }

    if (payload.jti && this.tokenRevocationService.isRevoked(payload.jti)) {
      throw new UnauthorizedException('Token has been revoked');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        deletedAt: true,
        company: { select: { id: true } },
        agent: { select: { companyId: true } },
      },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedException('User account no longer exists');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role as Role,
      companyId: user.company?.id ?? user.agent?.companyId,
      jti: payload.jti,
    };
  }
}
