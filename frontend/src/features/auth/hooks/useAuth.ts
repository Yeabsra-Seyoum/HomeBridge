'use client';

import { useAuth as useClerkAuth, useClerk, useUser } from '@clerk/nextjs';
import { useCallback, useMemo } from 'react';
import type { AuthStatus, AuthUser } from '@/types/auth';
import { isRole } from '../lib/role-policy';
import { clearAuthStorage } from '../lib/browser-storage';

// The auth contract other features use (Navbar, For You, …). Sign-in and
// sign-up steps live in the auth screens, not here.
export function useAuth(): {
  user: AuthUser | null;
  status: AuthStatus;
  logout: () => Promise<void>;
} {
  const { isLoaded, isSignedIn } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const { signOut } = useClerk();

  const user = useMemo<AuthUser | null>(() => {
    if (!isSignedIn || !clerkUser) return null;
    const role = clerkUser.publicMetadata.role;
    return {
      id: clerkUser.id,
      email: clerkUser.primaryEmailAddress?.emailAddress ?? '',
      firstName: clerkUser.firstName ?? '',
      lastName: clerkUser.lastName ?? '',
      imageUrl: clerkUser.hasImage ? clerkUser.imageUrl : undefined,
      role: isRole(role) ? role : null,
    };
  }, [isSignedIn, clerkUser]);

  const logout = useCallback(async () => {
    clearAuthStorage();
    await signOut({ redirectUrl: '/' });
  }, [signOut]);

  const status: AuthStatus = !isLoaded
    ? 'loading'
    : isSignedIn
      ? 'authed'
      : 'guest';
  return { user, status, logout };
}
