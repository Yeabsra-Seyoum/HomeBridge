import { registerAs } from '@nestjs/config';

export default registerAs('auth', () => ({
  jwtSecret: process.env.JWT_SECRET || 'default-jwt-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRATION_TIME || '1d',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'default-jwt-refresh-secret',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRATION_TIME || '7d',
}));
