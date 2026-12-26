'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { useAuthContext } from '@/providers/AuthProvider';
import { AFTER_AUTH_PATH } from '../lib/role-home';

// The last step of every successful sign-in and registration: load the new
// session, then open the homepage. No form picks its own destination.
export function useFinishAuth() {
  const router = useRouter();
  const { reload } = useAuthContext();

  return useCallback(async () => {
    await reload();
    router.replace(AFTER_AUTH_PATH);
    // Drop pages rendered for the previous visitor or account.
    router.refresh();
  }, [reload, router]);
}
