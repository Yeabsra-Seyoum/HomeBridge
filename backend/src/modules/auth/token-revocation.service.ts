import { Injectable } from '@nestjs/common';

const DEFAULT_REVOCATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * In-memory revocation store for rotated refresh tokens and logged-out session JTIs.
 */
@Injectable()
export class TokenRevocationService {
  private readonly revokedTokens = new Map<string, number>();

  revoke(jti: string, expiresAtMs?: number): void {
    this.pruneExpired();
    const fallbackExpiry = Date.now() + DEFAULT_REVOCATION_TTL_MS;
    this.revokedTokens.set(jti, expiresAtMs ?? fallbackExpiry);
  }

  isRevoked(jti: string): boolean {
    const expiresAt = this.revokedTokens.get(jti);
    if (expiresAt === undefined) {
      return false;
    }
    if (expiresAt <= Date.now()) {
      this.revokedTokens.delete(jti);
      return false;
    }
    return true;
  }

  private pruneExpired(): void {
    const now = Date.now();
    for (const [jti, expiresAt] of this.revokedTokens.entries()) {
      if (expiresAt <= now) {
        this.revokedTokens.delete(jti);
      }
    }
  }
}
