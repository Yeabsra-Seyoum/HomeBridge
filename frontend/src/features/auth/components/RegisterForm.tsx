'use client';

import { useAuth as useClerkAuth, useSignUp } from '@clerk/nextjs';
import { Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Stepper } from '@/components/Blocks/Stepper';
import {
  PASSWORD_MESSAGE,
  registerSchema,
  type RegisterField,
  type RegisterValues,
} from '../schemas/register';
import { mapClerkError, type AuthErrorView } from '../lib/clerk-errors';
import {
  fieldErrorsFrom,
  focusFirstError,
  type FieldErrors,
} from '../lib/form-errors';
import { navigateTo } from '../lib/finalize';
import { SIGNUP_STEPS, SIGNUP_STEPS_SHORT } from '../lib/steps';
import { markCodeSent } from '../hooks/useResendTimer';
import { AuthField, PasswordField } from './AuthField';
import { AuthShell } from './AuthShell';
import { FormBanner } from './FormBanner';
import { GoogleButton } from './GoogleButton';
import { OrDivider } from './OrDivider';
import { PhonePrefix } from './PhonePrefix';
import { SubmitButton } from './SubmitButton';

const FIELD_ORDER: RegisterField[] = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'password',
  'terms',
];
const fieldId = (field: RegisterField) => `register-${field}`;

const EMPTY: RegisterValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  terms: false,
};

// Validate one field on blur. The password is checked only on submit.
function validateField(field: RegisterField, values: RegisterValues) {
  if (field === 'password') return undefined;
  const result = registerSchema.shape[field].safeParse(values[field]);
  return result.success ? undefined : result.error.issues[0]?.message;
}

export function RegisterForm() {
  const { signUp } = useSignUp();
  const { isLoaded } = useClerkAuth();
  const router = useRouter();
  const editing = useSearchParams().get('edit') === '1';

  const [values, setValues] = useState<RegisterValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<RegisterField>>({});
  const [banner, setBanner] =
    useState<Extract<AuthErrorView, { type: 'banner' }>>();
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const prefilled = useRef(false);

  // "Change it" on the verify screen comes back here with ?edit=1. The
  // in-progress sign-up already holds what was typed, so refill from Clerk
  // instead of keeping a copy in browser storage. The password is not kept.
  useEffect(() => {
    if (!editing || prefilled.current || !isLoaded || !signUp?.id) return;
    prefilled.current = true;
    const phone = signUp.unsafeMetadata.phone?.replace(/^\+251/, '') ?? '';
    setValues({
      firstName: signUp.firstName ?? '',
      lastName: signUp.lastName ?? '',
      email: signUp.emailAddress ?? '',
      phone,
      password: '',
      terms: Boolean(signUp.legalAcceptedAt),
    });
  }, [editing, isLoaded, signUp]);

  const busy = submitting || googleLoading;

  function update<K extends RegisterField>(field: K, value: RegisterValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    // Typing clears the message for that field; it is checked again on blur
    // or submit, never on every key.
    if (errors[field])
      setErrors((current) => ({ ...current, [field]: undefined }));
    if (field === 'email' && banner?.kind === 'email-in-use')
      setBanner(undefined);
  }

  function blur(field: RegisterField) {
    const value = values[field];
    if (typeof value === 'string' && value.trim() === '') return;
    setErrors((current) => ({
      ...current,
      [field]: validateField(field, values),
    }));
  }

  function showError(view: AuthErrorView) {
    if (view.type === 'banner') {
      setBanner(view);
      return;
    }
    const field: RegisterField = view.field === 'code' ? 'email' : view.field;
    const next = { [field]: view.message };
    setErrors(next);
    focusFirstError(FIELD_ORDER, next, fieldId);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBanner(undefined);

    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      const next = fieldErrorsFrom<RegisterField>(parsed.error);
      setErrors(next);
      focusFirstError(FIELD_ORDER, next, fieldId);
      return;
    }
    setErrors({});
    if (!isLoaded || !signUp) {
      setBanner({
        type: 'banner',
        kind: 'generic',
        message: 'Still loading. Try again in a moment.',
      });
      return;
    }

    setSubmitting(true);
    const data = parsed.data;
    const details = {
      emailAddress: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      legalAccepted: true,
      unsafeMetadata: {
        ...(data.phone ? { phone: `+251${data.phone}` } : {}),
        signupIntent: 'BUYER' as const,
      },
    };

    // Coming back from "Change it" updates the same sign-up instead of
    // starting a second one.
    const resume =
      editing && signUp.id && signUp.status === 'missing_requirements';
    const { error } = resume
      ? await signUp.update(details)
      : await signUp.password(details);
    if (error) {
      setSubmitting(false);
      showError(mapClerkError(error, 'sign-up'));
      return;
    }

    // Instances without email verification finish here.
    if (signUp.status === 'complete') {
      await signUp.finalize({ navigate: navigateTo(router, '/continue') });
      return;
    }

    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) {
      setSubmitting(false);
      showError(mapClerkError(sent.error, 'sign-up'));
      return;
    }
    markCodeSent();
    router.push('/register/buyer/verify');
  }

  async function continueWithGoogle() {
    if (busy || !signUp) return;
    setBanner(undefined);
    setGoogleLoading(true);
    const { error } = await signUp.sso({
      strategy: 'oauth_google',
      redirectUrl: '/continue',
      redirectCallbackUrl: '/sso-callback',
      unsafeMetadata: { signupIntent: 'BUYER' },
    });
    if (error) {
      setGoogleLoading(false);
      showError(mapClerkError(error, 'sign-up'));
    }
  }

  return (
    <AuthShell
      headerAside={
        <p className="text-sm text-base-content/65">
          Have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Log in
          </Link>
        </p>
      }
    >
      <Stepper
        steps={SIGNUP_STEPS}
        shortSteps={SIGNUP_STEPS_SHORT}
        current={0}
        className="mb-6"
      />

      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Create your buyer account
      </h1>
      <p className="mt-2 text-base text-base-content/65">
        Save homes, chat with verified agents and sign contracts in one place.
        It&apos;s free.
      </p>

      <div className="mt-7 grid gap-5">
        <GoogleButton
          onClick={() => void continueWithGoogle()}
          loading={googleLoading}
          disabled={busy || !isLoaded}
        />
        <OrDivider label="or sign up with email" />

        {banner && (
          <FormBanner title={banner.message}>
            {banner.kind === 'email-in-use' && (
              <>
                <Link
                  href={`/login?email=${encodeURIComponent(values.email.trim())}`}
                  className="font-semibold text-error underline"
                >
                  Log in instead
                </Link>{' '}
                or use another email.
              </>
            )}
          </FormBanner>
        )}

        <form noValidate onSubmit={submit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <AuthField
              id={fieldId('firstName')}
              label="First name"
              autoComplete="given-name"
              value={values.firstName}
              error={errors.firstName}
              readOnly={busy}
              onChange={(event) => update('firstName', event.target.value)}
              onBlur={() => blur('firstName')}
            />
            <AuthField
              id={fieldId('lastName')}
              label="Last name"
              autoComplete="family-name"
              value={values.lastName}
              error={errors.lastName}
              readOnly={busy}
              onChange={(event) => update('lastName', event.target.value)}
              onBlur={() => blur('lastName')}
            />
          </div>

          <AuthField
            id={fieldId('email')}
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            icon={Mail}
            placeholder="name@example.com"
            value={values.email}
            error={errors.email}
            invalid={banner?.kind === 'email-in-use'}
            readOnly={busy}
            onChange={(event) => update('email', event.target.value)}
            onBlur={() => blur('email')}
          />

          <AuthField
            id={fieldId('phone')}
            label="Phone"
            labelAside={
              <span className="text-xs text-base-content/50">Optional</span>
            }
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            leading={<PhonePrefix />}
            placeholder="91 234 5678"
            value={values.phone}
            error={errors.phone}
            readOnly={busy}
            onChange={(event) => update('phone', event.target.value)}
            onBlur={() => blur('phone')}
          />

          <PasswordField
            id={fieldId('password')}
            label="Password"
            autoComplete="new-password"
            icon={Lock}
            value={values.password}
            error={errors.password}
            hint={errors.password ? undefined : PASSWORD_MESSAGE}
            readOnly={busy}
            onChange={(event) => update('password', event.target.value)}
          />

          <div className="grid gap-1.5">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-base-content/80">
              <input
                id={fieldId('terms')}
                type="checkbox"
                className={`checkbox checkbox-sm checkbox-primary mt-0.5 ${errors.terms ? 'border-error' : ''}`}
                checked={values.terms}
                disabled={busy}
                aria-invalid={errors.terms ? true : undefined}
                aria-describedby={
                  errors.terms ? 'register-terms-message' : undefined
                }
                onChange={(event) => update('terms', event.target.checked)}
              />
              <span>
                I agree to the{' '}
                <a
                  href="/about#trust-and-safety"
                  className="font-semibold text-primary hover:underline"
                >
                  Terms of Service
                </a>{' '}
                and{' '}
                <a
                  href="/about#trust-and-safety"
                  className="font-semibold text-primary hover:underline"
                >
                  Privacy Policy
                </a>
                .
              </span>
            </label>
            {errors.terms && (
              <p id="register-terms-message" className="text-sm text-error">
                {errors.terms}
              </p>
            )}
          </div>

          {/* Clerk renders its bot-protection challenge here when needed. */}
          <div id="clerk-captcha" />

          <SubmitButton
            // Until Clerk has loaded the button waits instead of failing.
            loading={submitting || !isLoaded}
            loadingLabel={isLoaded ? 'Creating your account…' : 'Loading…'}
          >
            Create account
          </SubmitButton>
        </form>

        <p className="text-center text-sm text-base-content/65">
          Are you an agent or a company?{' '}
          <Link
            href="/register/agent"
            className="font-semibold text-primary hover:underline"
          >
            Register here
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
