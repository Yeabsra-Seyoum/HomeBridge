'use client';

import { useAuth as useClerkAuth, useSignUp } from '@clerk/nextjs';
import { Info } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Stepper } from '@/components/Blocks/Stepper';
import { navigateTo } from '../lib/finalize';
import { CenteredAuthCard } from './CenteredAuthCard';
import { CodeStep } from './CodeStep';
import { SIGNUP_STEPS, SIGNUP_STEPS_SHORT } from '../lib/steps';

// Step 2 of sign-up: the 6-digit code Clerk emailed. Clerk keeps the
// in-progress sign-up on this browser, so refreshing this page still works.
export function VerifyEmail() {
  const { signUp } = useSignUp();
  const { isLoaded } = useClerkAuth();
  const router = useRouter();

  const email = signUp?.emailAddress ?? '';
  const inProgress = Boolean(signUp?.id && email);

  useEffect(() => {
    if (!isLoaded || !signUp) return;
    // Opened directly, or the sign-up expired: start again.
    if (!signUp.id || !signUp.emailAddress) {
      router.replace('/register/buyer');
      return;
    }
    // Verified earlier but the session was never activated (e.g. a refresh
    // in the 600 ms success moment): finish now.
    if (signUp.status === 'complete') {
      void signUp.finalize({ navigate: navigateTo(router, '/continue') });
    }
  }, [isLoaded, signUp, router]);

  return (
    <CenteredAuthCard
      headerAside={
        <p className="text-xs text-base-content/60 sm:text-sm">
          Need help?{' '}
          <Link
            href="/about#help-center"
            className="font-semibold text-primary hover:underline"
          >
            Contact support
          </Link>
        </p>
      }
      footnote={
        <span className="inline-flex items-center gap-1.5">
          <Info size={13} aria-hidden />
          Check your spam folder if the email doesn&apos;t arrive.
        </span>
      }
    >
      <Stepper
        steps={SIGNUP_STEPS}
        shortSteps={SIGNUP_STEPS_SHORT}
        current={1}
        className="mb-7"
      />

      {!isLoaded || !inProgress ? (
        <div className="grid min-h-64 place-items-center" role="status">
          <span className="loading loading-spinner loading-md text-primary" />
          <span className="sr-only">Loading</span>
        </div>
      ) : (
        <CodeStep
          email={email}
          verify={async (code) => {
            const { error } = await signUp.verifications.verifyEmailCode({
              code,
            });
            if (error) return error;
            // Accepted, but Clerk wants something this form doesn't collect.
            return signUp.status === 'complete'
              ? null
              : new Error(`Sign-up is ${signUp.status}`);
          }}
          resend={async () =>
            (await signUp.verifications.sendEmailCode()).error
          }
          onVerified={async () => {
            await signUp.finalize({
              navigate: navigateTo(router, '/continue'),
            });
          }}
          footer={
            <p>
              Wrong email?{' '}
              <Link
                href="/register/buyer?edit=1"
                className="font-semibold text-primary hover:underline"
              >
                Change it
              </Link>
            </p>
          }
        />
      )}
    </CenteredAuthCard>
  );
}
