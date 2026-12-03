'use client';

import { useAuth as useClerkAuth, useSignIn } from '@clerk/nextjs';
import { ArrowLeft, Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { loginSchema, type LoginValues } from '../schemas/login';
import { mapClerkError, type AuthErrorView } from '../lib/clerk-errors';
import {
  fieldErrorsFrom,
  focusFirstError,
  type FieldErrors,
} from '../lib/form-errors';
import { navigateTo } from '../lib/finalize';
import { safeNext } from '../lib/safe-next';
import { markCodeSent } from '../hooks/useResendTimer';
import { AuthField, PasswordField } from './AuthField';
import { AuthShell } from './AuthShell';
import { CodeStep } from './CodeStep';
import { FormBanner } from './FormBanner';
import { GoogleButton } from './GoogleButton';
import { OrDivider } from './OrDivider';
import { SubmitButton } from './SubmitButton';

type Field = keyof LoginValues;
const FIELD_ORDER: Field[] = ['email', 'password'];
const fieldId = (field: Field) => `login-${field}`;

type Banner = Extract<AuthErrorView, { type: 'banner' }>;

export function LoginForm() {
  const { signIn } = useSignIn();
  const { isLoaded } = useClerkAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const continuePath = next
    ? `/continue?next=${encodeURIComponent(next)}`
    : '/continue';

  const [values, setValues] = useState<LoginValues>({
    email: searchParams.get('email') ?? '',
    password: '',
  });
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [banner, setBanner] = useState<Banner>();
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  // New device: Clerk asks for an emailed code before finishing the login.
  const [codeStep, setCodeStep] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);

  const busy = submitting || googleLoading;

  function update(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field])
      setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function blur(field: Field) {
    if (field !== 'email' || values.email.trim() === '') return;
    const result = loginSchema.shape.email.safeParse(values.email);
    setErrors((current) => ({
      ...current,
      email: result.success ? undefined : result.error.issues[0]?.message,
    }));
  }

  function fail(view: AuthErrorView) {
    // Keep the email; clear only the password (spec).
    setValues((current) => ({ ...current, password: '' }));
    if (view.type === 'banner') {
      setBanner(view);
      passwordRef.current?.focus();
      return;
    }
    const field: Field = view.field === 'password' ? 'password' : 'email';
    const nextErrors = { [field]: view.message };
    setErrors(nextErrors);
    focusFirstError(FIELD_ORDER, nextErrors, fieldId);
  }

  async function finish() {
    if (!signIn) return;
    await signIn.finalize({ navigate: navigateTo(router, continuePath) });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBanner(undefined);

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors = fieldErrorsFrom<Field>(parsed.error);
      setErrors(nextErrors);
      focusFirstError(FIELD_ORDER, nextErrors, fieldId);
      return;
    }
    setErrors({});
    if (!isLoaded || !signIn) {
      setBanner({
        type: 'banner',
        kind: 'generic',
        message: 'Still loading. Try again in a moment.',
      });
      return;
    }

    setSubmitting(true);
    const { error } = await signIn.password({
      identifier: parsed.data.email,
      password: parsed.data.password,
    });
    if (error) {
      setSubmitting(false);
      fail(mapClerkError(error, 'sign-in'));
      return;
    }

    if (signIn.status === 'complete') {
      await finish();
      return;
    }

    const emailCode =
      (signIn.status === 'needs_client_trust' ||
        signIn.status === 'needs_second_factor') &&
      signIn.supportedSecondFactors.some(
        (factor) => factor.strategy === 'email_code',
      );
    if (emailCode) {
      const sent = await signIn.mfa.sendEmailCode();
      setSubmitting(false);
      if (sent.error) {
        fail(mapClerkError(sent.error, 'sign-in'));
        return;
      }
      markCodeSent();
      setCodeStep(true);
      return;
    }

    // Other second factors (authenticator apps, SMS) aren't offered to buyers.
    setSubmitting(false);
    fail({
      type: 'banner',
      kind: 'generic',
      message:
        "This account needs a sign-in step we don't support here yet. Contact support.",
    });
  }

  async function continueWithGoogle() {
    if (busy || !signIn) return;
    setBanner(undefined);
    setGoogleLoading(true);
    const { error } = await signIn.sso({
      strategy: 'oauth_google',
      redirectUrl: continuePath,
      redirectCallbackUrl: next
        ? `/sso-callback?next=${encodeURIComponent(next)}`
        : '/sso-callback',
    });
    if (error) {
      setGoogleLoading(false);
      fail(mapClerkError(error, 'sign-in'));
    }
  }

  if (codeStep && signIn) {
    return (
      <AuthShell>
        <button
          type="button"
          onClick={() => {
            setCodeStep(false);
            setSubmitting(false);
          }}
          className="mb-6 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-base-content/65 hover:text-primary"
        >
          <ArrowLeft size={16} aria-hidden /> Back to log in
        </button>
        <CodeStep
          email={values.email}
          title="Check your email"
          intro={
            <>
              This device is new to us, so we sent a 6-digit code to{' '}
              <strong className="font-semibold text-base-content">
                {values.email}
              </strong>
              .
            </>
          }
          submitLabel="Verify and log in"
          verify={async (code) => {
            const { error } = await signIn.mfa.verifyEmailCode({ code });
            if (error) return error;
            return signIn.status === 'complete'
              ? null
              : new Error(`Sign-in is ${signIn.status}`);
          }}
          resend={async () => (await signIn.mfa.sendEmailCode()).error}
          onVerified={finish}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Welcome back
      </h1>
      <p className="mt-2 text-base text-base-content/65">
        Log in to continue your home search.
      </p>

      <div className="mt-7 grid gap-5">
        {banner && (
          <FormBanner title={banner.message}>
            {banner.kind === 'wrong-credentials' && (
              <>
                Check them and try again, or{' '}
                <Link
                  href={`/forgot-password?email=${encodeURIComponent(values.email.trim())}`}
                  className="font-semibold text-error underline"
                >
                  reset your password
                </Link>
                .
              </>
            )}
            {banner.kind === 'google-only' && (
              <button
                type="button"
                className="font-semibold text-error underline"
                onClick={() => void continueWithGoogle()}
              >
                Continue with Google
              </button>
            )}
          </FormBanner>
        )}

        <GoogleButton
          onClick={() => void continueWithGoogle()}
          loading={googleLoading}
          disabled={busy || !isLoaded}
        />
        <OrDivider label="or log in with email" />

        <form noValidate onSubmit={submit} className="grid gap-4">
          <AuthField
            id={fieldId('email')}
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="username"
            icon={Mail}
            placeholder="name@example.com"
            value={values.email}
            error={errors.email}
            invalid={banner?.kind === 'wrong-credentials'}
            readOnly={busy}
            onChange={(event) => update('email', event.target.value)}
            onBlur={() => blur('email')}
          />
          <PasswordField
            ref={passwordRef}
            id={fieldId('password')}
            label="Password"
            labelAside={
              <Link
                href={`/forgot-password${values.email.trim() ? `?email=${encodeURIComponent(values.email.trim())}` : ''}`}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Forgot password?
              </Link>
            }
            autoComplete="current-password"
            icon={Lock}
            value={values.password}
            error={errors.password}
            invalid={banner?.kind === 'wrong-credentials'}
            readOnly={busy}
            onChange={(event) => update('password', event.target.value)}
          />

          <div id="clerk-captcha" />

          <SubmitButton
            arrow={false}
            // Until Clerk has loaded the button waits instead of failing.
            loading={submitting || !isLoaded}
            loadingLabel={isLoaded ? 'Logging in…' : 'Loading…'}
          >
            Log in
          </SubmitButton>
        </form>

        <p className="text-center text-sm text-base-content/65">
          New to HomeBridge?{' '}
          <Link
            href="/register/buyer"
            className="font-semibold text-primary hover:underline"
          >
            Create a buyer account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
