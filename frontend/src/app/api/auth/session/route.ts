import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import type { SessionPayload } from '@/types/auth';
import { backendFetch, type BackendUser } from '@/features/auth/server/backend';
import {
  SESSION_COOKIES,
  clearSession,
  isOnboarded,
  refreshTokens,
  toAuthUser,
  writeTokens,
} from '@/features/auth/server/session';
import { isExpiring } from '@/features/auth/lib/jwt';

// The browser's view of the session: who is signed in, and an access token
// for calling the API. ?refresh=1 forces a new token pair (after a 401).
// The proxy already refreshes a token that is about to expire, so this
// usually just reads the cookie.

const GUEST: SessionPayload = {
  user: null,
  accessToken: null,
  onboardingComplete: false,
};

function noStore(body: SessionPayload) {
  return NextResponse.json(body, {
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function GET(request: NextRequest) {
  const jar = await cookies();
  let accessToken = jar.get(SESSION_COOKIES.access)?.value;
  const force = request.nextUrl.searchParams.get('refresh') === '1';

  if (force || isExpiring(accessToken)) {
    const tokens = await refreshTokens(jar.get(SESSION_COOKIES.refresh)?.value);
    if (tokens) {
      writeTokens(jar, tokens);
      accessToken = tokens.accessToken;
    } else if (force || !accessToken || isExpiring(accessToken, 0)) {
      clearSession(jar);
      return noStore(GUEST);
    }
  }
  if (!accessToken) return noStore(GUEST);

  const me = await backendFetch<BackendUser>('auth/me', { token: accessToken });
  if (!me.ok) {
    // Only a rejected token ends the session; a backend outage does not.
    if (me.status === 401) clearSession(jar);
    return noStore(GUEST);
  }

  return noStore({
    user: toAuthUser(me.data),
    accessToken,
    onboardingComplete: isOnboarded(
      me.data,
      jar.get(SESSION_COOKIES.onboarded)?.value,
    ),
  });
}
