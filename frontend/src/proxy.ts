import {
  clerkClient,
  clerkMiddleware,
  createRouteMatcher,
} from '@clerk/nextjs/server';
import { NextResponse, type NextRequest } from 'next/server';
import type { Role } from '@/types/auth';
import { isRole } from '@/features/auth/lib/role-policy';
import { ROLE_AREA, ROLE_HOME } from '@/features/auth/lib/role-home';

// Route guard. This is a UX layer, not a security boundary: it keeps people
// off pages they can't use. The NestJS guards protect the data, because anyone
// can call the API without going through these pages.

const isGuestOnly = createRouteMatcher([
  '/login(.*)',
  '/register(.*)',
  '/forgot-password(.*)',
]);
const needsSession = createRouteMatcher(['/onboarding(.*)', '/continue(.*)']);

const roleAreas = (Object.entries(ROLE_AREA) as [Role, string[]][]).map(
  ([role, paths]) => ({
    role,
    matches: createRouteMatcher(paths.map((path) => `${path}(.*)`)),
  }),
);

function redirectTo(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, request.url));
}

function loginRedirect(request: NextRequest) {
  const url = new URL('/login', request.url);
  url.searchParams.set(
    'next',
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );
  return NextResponse.redirect(url);
}

export default clerkMiddleware(async (auth, request) => {
  const owner = roleAreas.find((area) => area.matches(request));
  const guestOnly = isGuestOnly(request);
  if (!owner && !guestOnly && !needsSession(request)) return;

  const { userId, sessionClaims } = await auth();

  if (!userId) {
    return owner || needsSession(request) ? loginRedirect(request) : undefined;
  }

  // Role and onboarding state come from the session token when the custom
  // claim is set up. If it isn't (or the token predates a metadata change),
  // read the user once from the Clerk Backend API, so nothing depends on
  // claims being fresh.
  let role: unknown = sessionClaims?.metadata?.role;
  let onboardingComplete = sessionClaims?.metadata?.onboardingComplete === true;
  if (!isRole(role)) {
    try {
      const user = await (await clerkClient()).users.getUser(userId);
      role = user.publicMetadata.role;
      onboardingComplete = user.publicMetadata.onboardingComplete === true;
    } catch {
      role = undefined;
    }
  }

  const { pathname, search } = request.nextUrl;

  // Signed in without a role yet: /continue sets one up. It is never
  // redirected from here, so the two can't loop.
  if (!isRole(role)) {
    if (pathname.startsWith('/continue')) return;
    const url = new URL('/continue', request.url);
    if (owner) url.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  if (guestOnly) return redirectTo(request, ROLE_HOME[role]);

  if (pathname.startsWith('/onboarding')) {
    if (role !== 'BUYER') return redirectTo(request, ROLE_HOME[role]);
    // Returning buyers skip the quiz, but the done screen stays reachable
    // right after it is finished.
    if (onboardingComplete && !pathname.startsWith('/onboarding/done')) {
      return redirectTo(request, ROLE_HOME.BUYER);
    }
    return;
  }

  if (owner && owner.role !== role) return redirectTo(request, ROLE_HOME[role]);
});

export const config = {
  matcher: [
    // Every page except Next internals and static files.
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // API routes, so auth() works in the mock backend.
    '/(api|trpc)(.*)',
  ],
};
