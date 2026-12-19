// Server-only helpers for calling the NestJS backend from server components,
// server actions and route handlers. Browser code never imports this file.
import { cookies } from 'next/headers';
import {
  AUTH_API_URL,
  backendFetch,
  type BackendResult,
} from '@/features/auth/server/backend';
import {
  SESSION_COOKIES,
  refreshTokens,
} from '@/features/auth/server/session';
import { isExpiring } from '@/features/auth/lib/jwt';
import type { BackendPaginated } from '@/types/backend';

export { AUTH_API_URL };
export type { BackendResult };

/** The backend base URL without a trailing slash. */
export const BACKEND_API_BASE = AUTH_API_URL;

/**
 * Reads the session cookies and returns a usable access token, refreshing it
 * with the refresh token when it is missing or about to expire. Server
 * components cannot rotate cookies, so the refreshed pair is returned for the
 * caller's own requests only; the proxy and /api/auth/session persist it.
 */
export async function getServerToken(): Promise<string | null> {
  const jar = await cookies();
  let accessToken = jar.get(SESSION_COOKIES.access)?.value;
  const refreshToken = jar.get(SESSION_COOKIES.refresh)?.value;
  if ((!accessToken || isExpiring(accessToken)) && refreshToken) {
    const rotated = await refreshTokens(refreshToken);
    if (rotated) accessToken = rotated.accessToken;
  }
  return accessToken ?? null;
}

/** A GET request whose failure is surfaced to the caller as `null`. */
export async function serverGet<T>(
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
  token?: string | null,
): Promise<T | null> {
  const result = await backendFetch<T>(path, { query, token: token ?? undefined });
  return result.ok ? result.data : null;
}

/** A paginated GET whose failure is surfaced as an empty page. */
export async function serverGetPage<T>(
  path: string,
  query: Record<string, string | number | boolean | undefined> = {},
  token?: string | null,
): Promise<BackendPaginated<T>> {
  return (
    (await serverGet<BackendPaginated<T>>(path, query, token)) ?? {
      items: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    }
  );
}
