import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface LoginLimits {
  maxFailures: number;
  windowMs: number;
  lockMs: number;
}

interface Attempts {
  /** Times of the attempts that have not (yet) succeeded */
  times: number[];
  lockedUntil: number;
}

/**
 * Login lockout per account (NFR-SEC-007). Kept in memory, like the token
 * revocation store: it resets on restart and assumes one API instance.
 */
@Injectable()
export class LoginAttemptsService {
  private readonly limits: LoginLimits;
  private readonly attempts = new Map<string, Attempts>();

  constructor(config: ConfigService) {
    this.limits = config.get<LoginLimits>('auth.login')!;
  }

  /**
   * Counts an attempt before the password is checked, so parallel guesses
   * can't slip past the limit. clear() takes it back on success.
   */
  register(email: string): void {
    const now = Date.now();
    this.pruneExpired(now);

    const entry = this.attempts.get(email) ?? { times: [], lockedUntil: 0 };
    if (entry.lockedUntil > now) {
      throw new HttpException(
        'Too many failed logins. Try again in a few minutes.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    entry.times = entry.times.filter((t) => t > now - this.limits.windowMs);
    entry.times.push(now);
    if (entry.times.length >= this.limits.maxFailures) {
      entry.times = [];
      entry.lockedUntil = now + this.limits.lockMs;
    }
    this.attempts.set(email, entry);
  }

  clear(email: string): void {
    this.attempts.delete(email);
  }

  private pruneExpired(now: number): void {
    for (const [email, { times, lockedUntil }] of this.attempts) {
      const last = times[times.length - 1] ?? 0;
      if (lockedUntil <= now && last <= now - this.limits.windowMs) {
        this.attempts.delete(email);
      }
    }
  }
}
