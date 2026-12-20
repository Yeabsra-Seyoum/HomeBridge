import type { AccountState, Role } from '../../../types/auth';
import { safeNext } from './safe-next.ts';

export const ROLE_HOME: Record<Role, string> = {
  BUYER: '/listings',
  AGENT: '/agent/listings',
  COMPANY: '/company',
  ADMIN: '/admin',
};

// The path each role's own pages live under. Used by the route guard.
export const ROLE_AREA: Record<Role, string[]> = {
  BUYER: [
    '/recommendations',
    '/saved',
    '/contracts',
    '/messages',
    '/payments',
    '/preferences',
  ],
  AGENT: ['/agent'],
  COMPANY: ['/company'],
  ADMIN: ['/admin'],
};

// Where a signed-in user goes after sign-up or login:
// a safe ?next= wins, then onboarding for buyers who haven't done it, then the
// role's home.
export function destinationAfterAuth(
  account: AccountState,
  next: string | null | undefined,
): string {
  const safe = safeNext(next);
  if (safe) return safe;
  if (!account.role) return '/';
  if (account.role === 'BUYER' && !account.onboardingComplete)
    return '/onboarding';
  return ROLE_HOME[account.role];
}
