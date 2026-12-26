import { NextResponse, type NextRequest } from 'next/server';
import type { Role } from '@/types/auth';
import {
  AFTER_AUTH_PATH,
  ROLE_AREA,
  ROLE_HOME,
} from '@/features/auth/lib/role-home';
import { decodeToken, isExpiring } from '@/features/auth/lib/jwt';
import { backendFetch, type BackendUser } from '@/features/auth/server/backend';
import {
  SESSION_COOKIES,
  clearSession,
  isOnboarded,
  refreshTokens,
  writeTokens,
} from '@/features/auth/server/session';

// Route guard. This is a UX layer, not a security boundary: it keeps people
// off pages they can't use. The NestJS guards protect the data, because anyone
// can call the API without going through these pages.
//
// It also keeps the session alive: when the access token is about to expire,
// it trades the refresh token for a new pair before the page renders.

const GUEST_ONLY = ['/login', '/register'];
const NEEDS_SESSION = ['/onboarding'];

const roleAreas = (Object.entries(ROLE_AREA) as [Role, string[]][]).map(
  ([role, paths]) => ({ role, paths }),
);

function under(pathname: string, paths: string[]) {
  return paths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Keep the session fresh.
  let accessToken = request.cookies.get(SESSION_COOKIES.access)?.value;
  const refreshToken = request.cookies.get(SESSION_COOKIES.refresh)?.value;
  // undefined: cookies unchanged; null: session ended; tokens: rotated.
  let rotated: Awaited<ReturnType<typeof refreshTokens>> | undefined;

  if (refreshToken && isExpiring(accessToken)) {
    rotated = await refreshTokens(refreshToken);
    accessToken = rotated?.accessToken;
  } else if (!refreshToken && accessToken && isExpiring(accessToken, 0)) {
    rotated = null;
    accessToken = undefined;
  }

  // Pages rendered for this request must see the same cookies the browser
  // will get back.
  if (rotated) {
    request.cookies.set(SESSION_COOKIES.access, rotated.accessToken);
    request.cookies.set(SESSION_COOKIES.refresh, rotated.refreshToken);
  } else if (rotated === null) {
    request.cookies.delete(SESSION_COOKIES.access);
    request.cookies.delete(SESSION_COOKIES.refresh);
  }

  function withSession(response: NextResponse) {
    if (rotated) writeTokens(response.cookies, rotated);
    else if (rotated === null) clearSession(response.cookies);
    return response;
  }
  const pass = () =>
    withSession(NextResponse.next({ request: { headers: request.headers } }));
  const redirectTo = (path: string) =>
    withSession(NextResponse.redirect(new URL(path, request.url)));
  // `from` only makes the login page offer company registration.
  const loginRedirect = () =>
    redirectTo(
      under(pathname, ROLE_AREA.COMPANY) ? '/login?from=company' : '/login',
    );

  // 2. Route guard. API routes are never redirected.
  if (pathname.startsWith('/api')) return pass();

  const owner = roleAreas.find((area) => under(pathname, area.paths));
  const guestOnly = under(pathname, GUEST_ONLY);
  const needsSession = under(pathname, NEEDS_SESSION);
  if (!owner && !guestOnly && !needsSession) return pass();

  const role = decodeToken(accessToken)?.role ?? null;
  if (!role) return owner || needsSession ? loginRedirect() : pass();

  if (guestOnly) return redirectTo(AFTER_AUTH_PATH);

  if (pathname.startsWith('/onboarding')) {
    if (role !== 'BUYER') return redirectTo(ROLE_HOME[role]);
    // Returning buyers skip the quiz, but the done screen stays reachable
    // right after it is finished. Skip this redirect for Server Action POSTs:
    // completeOnboarding() runs right after savePreferences() saves
    // buyerPreference on the backend, so auth/me already reports onboarded
    // and redirecting the action POST fails with "An unexpected response was
    // received from the server."
    if (
      !pathname.startsWith('/onboarding/done') &&
      !request.headers.has('next-action')
    ) {
      const userId = decodeToken(accessToken)?.sub;
      const cookie = request.cookies.get(SESSION_COOKIES.onboarded)?.value;
      let done = Boolean(userId) && cookie === userId;
      if (!done) {
        const me = await backendFetch<BackendUser>('auth/me', {
          token: accessToken,
        });
        done = me.ok && isOnboarded(me.data, cookie);
      }
      if (done) return redirectTo(ROLE_HOME.BUYER);
    }
    return pass();
  }

  if (owner && owner.role !== role) return redirectTo(ROLE_HOME[role]);
  return pass();
}

export const config = {
  matcher: [
    // Every page except Next internals and static files.
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // API routes, so the session is refreshed before /api/auth/session.
    '/(api|trpc)(.*)',
  ],
};
