'use client';

import { HandleSSOCallback } from '@clerk/nextjs';
import { useRouter, useSearchParams } from 'next/navigation';
import { navigateTo } from '../lib/finalize';
import { safeNext } from '../lib/safe-next';

// Google sends the buyer back here. Clerk finishes the sign-in or sign-up and
// we hand over to /continue, which picks the landing page. If Google was
// cancelled, the buyer simply lands back on the form they came from.
export function SsoCallback() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));

  return (
    <div
      className="grid min-h-screen place-items-center bg-base-100"
      role="status"
    >
      <div className="grid justify-items-center gap-3 text-sm text-base-content/65">
        <span className="loading loading-spinner loading-md text-primary" />
        Signing you in…
      </div>
      <HandleSSOCallback
        navigateToApp={navigateTo(
          router,
          next ? `/continue?next=${encodeURIComponent(next)}` : '/continue',
        )}
        navigateToSignIn={() => router.replace('/login')}
        navigateToSignUp={() => router.replace('/register/buyer')}
      />
    </div>
  );
}
