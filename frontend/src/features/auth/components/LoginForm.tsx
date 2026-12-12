'use client';

import { Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { useAuthContext } from '@/providers/AuthProvider';
import { login } from '../actions/auth';
import { loginSchema, type LoginValues } from '../schemas/login';
import {
  GENERIC_ERROR,
  mapAuthError,
  type AuthErrorView,
} from '../lib/auth-errors';
import {
  fieldErrorsFrom,
  focusFirstError,
  type FieldErrors,
} from '../lib/form-errors';
import { destinationAfterAuth } from '../lib/role-home';
import { safeNext } from '../lib/safe-next';
import { AuthField, PasswordField } from './AuthField';
import { AuthShell } from './AuthShell';
import { FormBanner } from './FormBanner';
import { SubmitButton } from './SubmitButton';

type Field = keyof LoginValues;
const FIELD_ORDER: Field[] = ['email', 'password'];
const fieldId = (field: Field) => `login-${field}`;

type Banner = Extract<AuthErrorView, { type: 'banner' }>;

export function LoginForm() {
  const router = useRouter();
  const { reload } = useAuthContext();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const registeredCompany = searchParams.get('registered') === 'company';
  const fromCompany =
    registeredCompany ||
    searchParams.get('from') === 'company' ||
    Boolean(next?.startsWith('/company'));

  const [values, setValues] = useState<LoginValues>({
    email: searchParams.get('email') ?? '',
    password: '',
  });
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [banner, setBanner] = useState<Banner>();
  const [submitting, setSubmitting] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);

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

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setBanner(undefined);

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors = fieldErrorsFrom<Field>(parsed.error);
      setErrors(nextErrors);
      focusFirstError(FIELD_ORDER, nextErrors, fieldId);
      return;
    }
    setErrors({});
    setSubmitting(true);

    try {
      const result = await login(parsed.data);
      if (!result.ok) {
        setSubmitting(false);
        fail(mapAuthError(result.error, 'sign-in'));
        return;
      }
      await reload();
      const targetNext =
        next?.startsWith('/verification-status') &&
        result.account.role !== 'COMPANY'
          ? null
          : next;
      router.replace(destinationAfterAuth(result.account, targetNext));
      router.refresh();
    } catch {
      setSubmitting(false);
      fail({ type: 'banner', kind: 'generic', message: GENERIC_ERROR });
    }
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
        {registeredCompany && !banner && (
          <div
            role="status"
            className="rounded-xl border border-primary/25 bg-primary/8 px-3.5 py-3 text-sm text-base-content"
          >
            <p className="font-semibold text-primary">
              Company registration submitted
            </p>
            <p className="mt-0.5 text-xs text-base-content/70">
              Sign in with your company account to view your verification
              status.
            </p>
          </div>
        )}
        {banner && (
          <FormBanner title={banner.message}>
            {banner.kind === 'wrong-credentials' && 'Check them and try again.'}
          </FormBanner>
        )}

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
            readOnly={submitting}
            onChange={(event) => update('email', event.target.value)}
            onBlur={() => blur('email')}
          />
          <PasswordField
            ref={passwordRef}
            id={fieldId('password')}
            label="Password"
            autoComplete="current-password"
            icon={Lock}
            value={values.password}
            error={errors.password}
            invalid={banner?.kind === 'wrong-credentials'}
            readOnly={submitting}
            onChange={(event) => update('password', event.target.value)}
          />

          <SubmitButton
            arrow={false}
            loading={submitting}
            loadingLabel="Logging in…"
          >
            Log in
          </SubmitButton>
        </form>

        <p className="text-center text-sm text-base-content/65">
          New to HomeBridge?{' '}
          <Link
            href={fromCompany ? '/register/company' : '/register/buyer'}
            className="font-semibold text-primary hover:underline"
          >
            {fromCompany ? 'Register company' : 'Create a buyer account'}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
