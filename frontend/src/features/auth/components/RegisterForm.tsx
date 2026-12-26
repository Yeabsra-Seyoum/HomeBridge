'use client';

import { Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Stepper } from '@/components/Blocks/Stepper';
import { useAuthContext } from '@/providers/AuthProvider';
import { registerBuyer } from '../actions/auth';
import {
  PASSWORD_MESSAGE,
  registerSchema,
  type RegisterField,
  type RegisterValues,
} from '../schemas/register';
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
import { SIGNUP_STEPS, SIGNUP_STEPS_SHORT } from '../lib/steps';
import { AuthField, PasswordField } from './AuthField';
import { AuthShell } from './AuthShell';
import { FormBanner } from './FormBanner';
import { PhonePrefix } from './PhonePrefix';
import { RoleSelectionDialog } from './RoleSelectionDialog';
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
  const router = useRouter();
  const { reload } = useAuthContext();

  const [values, setValues] = useState<RegisterValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<RegisterField>>({});
  const [banner, setBanner] =
    useState<Extract<AuthErrorView, { type: 'banner' }>>();
  const [submitting, setSubmitting] = useState(false);
  const [choosingRole, setChoosingRole] = useState(false);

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
    const next = { [view.field]: view.message };
    setErrors(next);
    focusFirstError(FIELD_ORDER, next, fieldId);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setBanner(undefined);

    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      const next = fieldErrorsFrom<RegisterField>(parsed.error);
      setErrors(next);
      focusFirstError(FIELD_ORDER, next, fieldId);
      return;
    }
    setErrors({});
    setSubmitting(true);

    const data = parsed.data;
    try {
      const result = await registerBuyer({
        fullName: `${data.firstName} ${data.lastName}`,
        email: data.email,
        password: data.password,
        ...(data.phone ? { phone: `+251${data.phone}` } : {}),
      });
      if (!result.ok) {
        setSubmitting(false);
        showError(mapAuthError(result.error, 'sign-up'));
        return;
      }
      await reload();
      router.replace(destinationAfterAuth(result.account, null));
      router.refresh();
    } catch {
      setSubmitting(false);
      showError({ type: 'banner', kind: 'generic', message: GENERIC_ERROR });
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
              readOnly={submitting}
              onChange={(event) => update('firstName', event.target.value)}
              onBlur={() => blur('firstName')}
            />
            <AuthField
              id={fieldId('lastName')}
              label="Last name"
              autoComplete="family-name"
              value={values.lastName}
              error={errors.lastName}
              readOnly={submitting}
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
            readOnly={submitting}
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
            readOnly={submitting}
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
            readOnly={submitting}
            onChange={(event) => update('password', event.target.value)}
          />

          <div className="grid gap-1.5">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-base-content/80">
              <input
                id={fieldId('terms')}
                type="checkbox"
                className={`checkbox checkbox-sm checkbox-primary mt-0.5 ${errors.terms ? 'border-error' : ''}`}
                checked={values.terms}
                disabled={submitting}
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

          <SubmitButton
            loading={submitting}
            loadingLabel="Creating your account…"
          >
            Create account
          </SubmitButton>
        </form>

        <p className="text-center text-sm text-base-content/65">
          Are you an agent or a company?{' '}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setChoosingRole(true)}
            className="cursor-pointer rounded-sm font-semibold text-primary outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
          >
            Register here
          </button>
        </p>
      </div>

      <RoleSelectionDialog
        open={choosingRole}
        onClose={() => setChoosingRole(false)}
      />
    </AuthShell>
  );
}
