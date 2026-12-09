'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { useAuthContext } from '@/providers/AuthProvider';
import type { AuthStatus, AuthUser } from '@/types/auth';

// The auth contract other features use (Navbar, For You, …). Sign-in and
// sign-up steps live in the auth screens, not here.
export function useAuth(): {
  user: AuthUser | null;
  status: AuthStatus;
  onboardingComplete: boolean;
  logout: () => Promise<void>;
} {
  const {
    user,
    status,
    onboardingComplete,
    logout: endSession,
  } = useAuthContext();
  const router = useRouter();

  const logout = useCallback(async () => {
    await endSession();
    router.replace('/');
    router.refresh();
  }, [endSession, router]);

  return { user, status, onboardingComplete, logout };
}
