'use client';

import { useAuth as useClerkAuth, useClerk, useUser } from '@clerk/nextjs';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ensureBuyerRole } from '../actions/account';
import { destinationAfterAuth } from '../lib/role-home';
import { CenteredAuthCard } from './CenteredAuthCard';
import { FormBanner } from './FormBanner';

const MAX_ATTEMPTS = 3;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Outcome = { to: string } | { problem: 'no-role' | 'error' };

// Sets up the account on the server (fresh read, never from session claims),
// refreshes the session token so the route guard sees the role, and works
// out where to go. Retries a few times, then gives up with an error.
async function settleAccount(
  next: string | null,
  refreshSession: () => Promise<unknown>,
): Promise<Outcome> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const result = await ensureBuyerRole().catch(() => null);
    if (result?.ok) {
      await refreshSession().catch(() => {});
      return { to: destinationAfterAuth(result.account, next) };
    }
    if (result?.reason === 'signed-out') return { to: '/login' };
    if (result?.reason === 'no-role') return { problem: 'no-role' };
    if (attempt < MAX_ATTEMPTS) await wait(500 * attempt);
  }
  return { problem: 'error' };
}

// The single place that decides where a user lands after sign-up, login or
// Google.
export function ContinueRouter() {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const next = useSearchParams().get('next');
  const [problem, setProblem] = useState<'no-role' | 'error' | null>(null);
  const started = useRef(false);

  const latest = { next, user, getToken, router };
  const settle = () =>
    settleAccount(latest.next, () =>
      Promise.allSettled([
        latest.user?.reload(),
        latest.getToken({ skipCache: true }),
      ]),
    ).then((outcome) => {
      if ('to' in outcome) latest.router.replace(outcome.to);
      else setProblem(outcome.problem);
    });

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.replace('/login');
      return;
    }
    if (started.current) return;
    started.current = true;
    void settle();
    // settle reads the latest values itself; run it once per page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, router]);

  if (!problem) {
    return (
      <div
        className="grid min-h-screen place-items-center bg-base-100"
        role="status"
      >
        <div className="grid justify-items-center gap-3 text-sm text-base-content/65">
          <span className="loading loading-spinner loading-md text-primary" />
          Signing you in…
        </div>
      </div>
    );
  }

  return (
    <CenteredAuthCard>
      <div className="grid gap-5">
        {problem === 'no-role' ? (
          <FormBanner
            tone="warning"
            title="Your account is still being set up."
          >
            Agent and company accounts are activated after verification. Contact
            support if this takes longer than expected.
          </FormBanner>
        ) : (
          <FormBanner title="We couldn't finish signing you in.">
            Check your connection and try again.
          </FormBanner>
        )}
        {problem === 'error' && (
          <button
            type="button"
            className="btn btn-primary h-[46px] rounded-[11px]"
            onClick={() => {
              setProblem(null);
              void settle();
            }}
          >
            Try again
          </button>
        )}
        <button
          type="button"
          className="btn btn-ghost h-[46px] rounded-[11px]"
          onClick={() => void signOut({ redirectUrl: '/' })}
        >
          Sign out
        </button>
      </div>
    </CenteredAuthCard>
  );
}
