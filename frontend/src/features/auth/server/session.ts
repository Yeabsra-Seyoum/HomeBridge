// Server only: imported by server actions, route handlers and the proxy.
//
// The session is the backend's JWT pair, kept in httpOnly cookies so page
// scripts can never read the refresh token. The browser gets the short-lived
// access token from /api/auth/session when it needs to call the API.

import { decodeToken } from '../lib/jwt.ts';
import { isRole, type AuthUser } from '../../../types/auth.ts';
import {
  backendFetch,
  type BackendTokens,
  type BackendUser,
} from './backend.ts';

export const SESSION_COOKIES = {
  access: 'hb_access',
  refresh: 'hb_refresh',
  // userId of a buyer who finished or skipped onboarding on this device.
  onboarded: 'hb_onboarded',
} as const;

type CookieOptions = {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'lax';
  path: string;
  maxAge: number;
};

// Matches both cookies() from next/headers and NextResponse#cookies.
export type CookieJar = {
  set: (name: string, value: string, options: CookieOptions) => unknown;
  delete: (name: string) => unknown;
};

function optionsFor(token: string, fallbackSeconds: number): CookieOptions {
  const exp = decodeToken(token)?.exp;
  const maxAge = exp
    ? Math.max(0, exp - Math.floor(Date.now() / 1000))
    : fallbackSeconds;
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  };
}

export function writeTokens(jar: CookieJar, tokens: BackendTokens) {
  jar.set(
    SESSION_COOKIES.access,
    tokens.accessToken,
    optionsFor(tokens.accessToken, 60 * 60 * 24),
  );
  jar.set(
    SESSION_COOKIES.refresh,
    tokens.refreshToken,
    optionsFor(tokens.refreshToken, 60 * 60 * 24 * 7),
  );
}

export function clearSession(jar: CookieJar) {
  jar.delete(SESSION_COOKIES.access);
  jar.delete(SESSION_COOKIES.refresh);
}

export function markOnboarded(jar: CookieJar, userId: string) {
  jar.set(SESSION_COOKIES.onboarded, userId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
}

// Trades a refresh token for a new pair. The backend revokes the old refresh
// token, so the caller must store the new pair.
export async function refreshTokens(
  refreshToken: string | undefined,
): Promise<BackendTokens | null> {
  if (!refreshToken) return null;
  const result = await backendFetch<BackendTokens>('auth/refresh', {
    method: 'POST',
    body: { refreshToken },
  });
  return result.ok ? result.data : null;
}

export function toAuthUser(user: BackendUser): AuthUser {
  const fullName = user.fullName?.trim() ?? '';
  const [firstName = '', ...rest] = fullName.split(/\s+/);
  return {
    id: user.id,
    email: user.email,
    fullName,
    firstName,
    lastName: rest.join(' '),
    phone: user.phone,
    role: isRole(user.role) ? user.role : null,
  };
}

// A buyer is done with onboarding once they have saved preferences on the
// backend, or finished/skipped the quiz on this device (while preferences
// still go to the mock API).
export function isOnboarded(user: BackendUser, onboardedCookie?: string) {
  return Boolean(user.buyerPreference) || onboardedCookie === user.id;
}
