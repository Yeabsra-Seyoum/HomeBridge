'use client';

import { useAuth as useClerkAuth, useSignIn } from '@clerk/nextjs';
import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { PASSWORD_MESSAGE } from '../schemas/register';
import { newPasswordSchema, resetEmailSchema } from '../schemas/login';
import { mapClerkError, type AuthErrorView } from '../lib/clerk-errors';
import { navigateTo } from '../lib/finalize';
import { markCodeSent } from '../hooks/useResendTimer';
import { AuthField, PasswordField } from './AuthField';
import { CenteredAuthCard } from './CenteredAuthCard';
import { CodeStep } from './CodeStep';
import { FormBanner } from './FormBanner';
import { SubmitButton } from './SubmitButton';

type Step = 'email' | 'code' | 'password';
type Banner = Extract<AuthErrorView, { type: 'banner' }>;

// Email → 6-digit code → new password. Not in the PDF (it only links here),
// so it reuses the login and verify building blocks.
export function ForgotPassword() {
  const { signIn } = useSignIn();
  const { isLoaded } = useClerkAuth();
  const router = useRouter();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(useSearchParams().get('email') ?? '');
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [banner, setBanner] = useState<Banner>();
  const [submitting, setSubmitting] = useState(false);

  function show(view: AuthErrorView) {
    if (view.type === 'banner') setBanner(view);
    else setFieldError(view.message);
  }

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setBanner(undefined);
    const parsed = resetEmailSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      document.getElementById('reset-email')?.focus();
      return;
    }
    if (!isLoaded || !signIn) return;

    setSubmitting(true);
    const created = await signIn.create({ identifier: parsed.data.email });
    const sent = created.error
      ? created
      : await signIn.resetPasswordEmailCode.sendCode();
    setSubmitting(false);
    if (sent.error) {
      show(mapClerkError(sent.error, 'reset'));
      return;
    }
    markCodeSent();
    setStep('code');
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    if (submitting || !signIn) return;
    setBanner(undefined);
    const parsed = newPasswordSchema.safeParse({ password });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      document.getElementById('reset-password')?.focus();
      return;
    }

    setSubmitting(true);
    const { error } = await signIn.resetPasswordEmailCode.submitPassword({
      password: parsed.data.password,
      signOutOfOtherSessions: true,
    });
    if (error) {
      setSubmitting(false);
      show(mapClerkError(error, 'reset'));
      return;
    }
    if (signIn.status === 'complete') {
      await signIn.finalize({ navigate: navigateTo(router, '/continue') });
      return;
    }
    setSubmitting(false);
    setBanner({
      type: 'banner',
      kind: 'generic',
      message: 'Your password was changed. Log in with your new password.',
    });
  }

  const backToLogin = (
    <Link
      href={`/login${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ''}`}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-base-content/65 hover:text-primary"
    >
      <ArrowLeft size={16} aria-hidden /> Back to log in
    </Link>
  );

  return (
    <CenteredAuthCard headerAside={backToLogin}>
      {step === 'code' && signIn ? (
        <CodeStep
          email={email}
          title="Check your email"
          submitLabel="Continue"
          verify={async (code) =>
            (await signIn.resetPasswordEmailCode.verifyCode({ code })).error
          }
          resend={async () =>
            (await signIn.resetPasswordEmailCode.sendCode()).error
          }
          onVerified={() => {
            setFieldError(undefined);
            setStep('password');
          }}
          footer={
            <p>
              Wrong email?{' '}
              <button
                type="button"
                className="font-semibold text-primary hover:underline"
                onClick={() => setStep('email')}
              >
                Change it
              </button>
            </p>
          }
        />
      ) : (
        <form
          noValidate
          onSubmit={step === 'email' ? sendCode : savePassword}
          className="grid gap-6"
        >
          <div className="grid justify-items-center gap-2 text-center">
            <span className="grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
              <KeyRound size={22} aria-hidden />
            </span>
            <h1 className="text-2xl font-bold tracking-[-0.4px]">
              {step === 'email'
                ? 'Reset your password'
                : 'Choose a new password'}
            </h1>
            <p className="text-sm text-base-content/65">
              {step === 'email'
                ? "Enter your account email and we'll send you a 6-digit code."
                : `For ${email}. You'll be logged in once it's saved.`}
            </p>
          </div>

          {banner && (
            <FormBanner title={banner.message}>
              {banner.kind === 'google-only' &&
                'Use “Continue with Google” on the login page instead.'}
            </FormBanner>
          )}

          {step === 'email' ? (
            <AuthField
              id="reset-email"
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="email"
              icon={Mail}
              placeholder="name@example.com"
              value={email}
              error={fieldError}
              readOnly={submitting}
              autoFocus
              onChange={(event) => {
                setEmail(event.target.value);
                setFieldError(undefined);
              }}
            />
          ) : (
            <PasswordField
              id="reset-password"
              label="New password"
              autoComplete="new-password"
              icon={Lock}
              value={password}
              error={fieldError}
              hint={fieldError ? undefined : PASSWORD_MESSAGE}
              readOnly={submitting}
              autoFocus
              onChange={(event) => {
                setPassword(event.target.value);
                setFieldError(undefined);
              }}
            />
          )}

          <SubmitButton
            arrow={false}
            loading={submitting}
            loadingLabel={step === 'email' ? 'Sending code…' : 'Saving…'}
          >
            {step === 'email' ? 'Send code' : 'Save and log in'}
          </SubmitButton>
        </form>
      )}
    </CenteredAuthCard>
  );
}
