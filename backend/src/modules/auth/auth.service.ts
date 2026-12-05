import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { LoginDto, RegisterDto, RefreshTokenDto } from './dto';
import { ActiveUserData } from '../../common/interfaces';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto) {
    // Scaffold implementation ready to be wired with database repository
    const mockUser = {
      id: 'usr_' + Date.now(),
      email: registerDto.email,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      role: registerDto.role,
      companyId: registerDto.companyId,
    };

    const tokens = await this.generateTokens(mockUser);
    return {
      user: mockUser,
      ...tokens,
    };
  }

  async login(loginDto: LoginDto) {
    // Scaffold implementation ready to be wired with user password verification
    const mockUser = {
      id: 'usr_mock_id',
      email: loginDto.email,
      firstName: 'Jane',
      lastName: 'Doe',
      role: 'BUYER' as const,
    };

    const tokens = await this.generateTokens(mockUser);
    return {
      user: mockUser,
      ...tokens,
    };
  }

  async refreshToken(refreshTokenDto: RefreshTokenDto) {
    try {
      const payload = this.jwtService.verify(refreshTokenDto.refreshToken, {
        secret: this.configService.get<string>('auth.jwtRefreshSecret'),
      });

      return this.generateTokens({
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        companyId: payload.companyId,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async getProfile(user: ActiveUserData) {
    return user;
  }

  private async generateTokens(user: {
    id: string;
    email: string;
    role: string;
    companyId?: string;
  }) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('auth.jwtSecret'),
        expiresIn: this.configService.get<string>('auth.jwtExpiresIn', '1d'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('auth.jwtRefreshSecret'),
        expiresIn: this.configService.get<string>(
          'auth.jwtRefreshExpiresIn',
          '7d',
        ),
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
    };
  }
}
