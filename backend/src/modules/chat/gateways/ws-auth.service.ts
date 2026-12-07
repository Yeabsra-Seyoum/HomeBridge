import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { Role } from '../../../common/enums/role.enum';
import { ActiveUserData } from '../../../common/interfaces';
import { PrismaService } from '../../../database/prisma.service';
import { TokenRevocationService } from '../../auth/token-revocation.service';

interface AccessTokenPayload {
  sub: string;
  jti?: string;
  type?: 'access' | 'refresh';
}

/**
 * Authenticates a socket from its handshake, applying the same checks as
 * the HTTP JwtStrategy: valid access token, not revoked, user still active.
 *
 * Clients send the token as `io(url, { auth: { token } })`, or in an
 * `Authorization: Bearer <token>` header.
 */
@Injectable()
export class WsAuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly tokenRevocationService: TokenRevocationService,
  ) {}

  async authenticate(client: Socket): Promise<ActiveUserData> {
    const token = this.extractToken(client);
    if (!token) {
      throw new UnauthorizedException('Missing access token');
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.configService.get<string>('auth.jwtSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (!payload?.sub || payload.type === 'refresh') {
      throw new UnauthorizedException('Invalid token payload');
    }
    if (payload.jti && this.tokenRevocationService.isRevoked(payload.jti)) {
      throw new UnauthorizedException('Token has been revoked');
    }

    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null },
      select: { id: true, email: true, role: true },
    });
    if (!user) {
      throw new UnauthorizedException('User account no longer exists');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role as Role,
      jti: payload.jti,
    };
  }

  private extractToken(client: Socket): string | undefined {
    const fromAuth = client.handshake?.auth?.token;
    if (typeof fromAuth === 'string' && fromAuth) {
      return fromAuth.replace(/^Bearer\s+/i, '');
    }

    const header = client.handshake?.headers?.authorization;
    if (typeof header === 'string' && /^Bearer\s+/i.test(header)) {
      return header.replace(/^Bearer\s+/i, '');
    }

    return undefined;
  }
}
