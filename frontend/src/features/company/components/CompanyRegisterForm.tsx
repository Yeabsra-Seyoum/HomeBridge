'use client';

import Link from 'next/link';
import {
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type RefObject,
} from 'react';
import { AppButton } from '@/components/Blocks/Button';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/Blocks/ToastNotification';
import { useFinishAuth } from '@/features/auth/hooks/useFinishAuth';
import { registerCompany } from '@/features/auth/actions/auth';
import { AuthField, PasswordField } from '@/features/auth/components/AuthField';
import { AuthShell } from '@/features/auth/components/AuthShell';
import { BackToBuyerLink } from '@/features/auth/components/BackToBuyerLink';
import { FormBanner } from '@/features/auth/components/FormBanner';
import { PhonePrefix } from '@/features/auth/components/PhonePrefix';
import {
  GENERIC_ERROR,
  mapAuthError,
  type AuthErrorView,
} from '@/features/auth/lib/auth-errors';
import {
  fieldErrorsFrom,
  focusFirstError,
  type FieldErrors,
} from '@/features/auth/lib/form-errors';
import { PASSWORD_MESSAGE } from '@/features/auth/schemas/register';
import {
  companySignUpSchema,
  validateProofFile,
  type CompanySignUpField,
  type CompanySignUpValues,
} from '../schemas/company';

type Field = CompanySignUpField | 'proof';

const FIELD_ORDER: Field[] = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'password',
  'legalName',
  'registrationNumber',
  'address',
  'contactEmail',
  'contactPhone',
  'proof',
  'terms',
];

const FIELD_IDS: Record<Field, string> = {
  firstName: 'company-first-name',
  lastName: 'company-last-name',
  email: 'company-account-email',
  phone: 'company-account-phone',
  password: 'company-password',
  legalName: 'company-legal-name',
  registrationNumber: 'company-reg-number',
  address: 'company-address',
  contactEmail: 'company-contact-email',
  contactPhone: 'company-contact-phone',
  proof: 'company-proof',
  terms: 'company-terms',
};
const fieldId = (field: Field) => FIELD_IDS[field];

// Backend validation messages start with the property name.
const COMPANY_PROPERTIES: [string, Field, string][] = [
  ['legalName', 'legalName', 'Enter the legal company name'],
  ['registrationNumber', 'registrationNumber', 'Enter a valid registration number'],
  ['address', 'address', 'Enter the business address'],
  ['contactEmail', 'contactEmail', 'Enter a valid email, like info@company.et'],
  ['contactPhone', 'contactPhone', 'Enter a valid Ethiopian phone number'],
];

const INITIAL_VALUES: CompanySignUpValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  terms: false,
  legalName: '',
  registrationNumber: '',
  address: '',
  contactEmail: '',
  contactPhone: '',
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function CompanyRegisterForm() {
  const finishAuth = useFinishAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<CompanySignUpValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [banner, setBanner] =
    useState<Extract<AuthErrorView, { type: 'banner' }>>();
  const [submitting, setSubmitting] = useState(false);

  function updateField<K extends CompanySignUpField>(
    field: K,
    value: CompanySignUpValues[K],
  ) {
    setValues((curr) => ({ ...curr, [field]: value }));
    if (errors[field]) setErrors((curr) => ({ ...curr, [field]: undefined }));
    if (field === 'email' && banner?.kind === 'email-in-use')
      setBanner(undefined);
  }

  function handleFileSelect(file: File | null) {
    const err = validateProofFile(file);
    setProofFile(err ? null : file);
    setErrors((curr) => ({ ...curr, proof: err }));
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (submitting) return;
    handleFileSelect(event.dataTransfer.files?.[0] ?? null);
  }

  function showFieldError(field: Field, message: string) {
    const next = { [field]: message };
    setErrors(next);
    focusFirstError(FIELD_ORDER, next, fieldId);
  }

  // Turns a failed sign-up into a field message or a banner.
  function showSignUpError(error: {
    status: number;
    message: string;
    details?: string[];
  }) {
    const first = error.details?.[0] ?? error.message;
    if (error.status === 409 && /registration number/i.test(first)) {
      showFieldError(
        'registrationNumber',
        'This registration number is already registered on HomeBridge.',
      );
      return;
    }
    if (error.status === 413 || (error.status === 400 && /file type/i.test(first))) {
      showFieldError('proof', 'Upload a PDF, JPG, or PNG file up to 10 MB.');
      return;
    }
    if (error.status === 502 || error.status === 503) {
      setBanner({
        type: 'banner',
        kind: 'generic',
        message:
          "We couldn't store your document right now, so your account was not created. Try again in a few minutes.",
      });
      return;
    }
    if (error.status === 400) {
      const match = COMPANY_PROPERTIES.find(([property]) =>
        first.startsWith(property),
      );
      if (match) {
        showFieldError(match[1], match[2]);
        return;
      }
    }
    const view = mapAuthError(error, 'sign-up');
    if (view.type === 'banner') setBanner(view);
    else showFieldError(view.field, view.message);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setBanner(undefined);

    const parsed = companySignUpSchema.safeParse(values);
    const fileError = validateProofFile(proofFile);
    if (!parsed.success || fileError) {
      const next: FieldErrors<Field> = parsed.success
        ? {}
        : fieldErrorsFrom<CompanySignUpField>(parsed.error);
      if (fileError) next.proof = fileError;
      setErrors(next);
      focusFirstError(FIELD_ORDER, next, fieldId);
      return;
    }
    setErrors({});

    const data = parsed.data;
    try {
      setSubmitting(true);
      const form = new FormData();
      const fields = {
        fullName: `${data.firstName} ${data.lastName}`,
        email: data.email,
        password: data.password,
        phone: `+251${data.phone}`,
        legalName: data.legalName,
        registrationNumber: data.registrationNumber,
        address: data.address,
        contactEmail: data.contactEmail,
        contactPhone: `+251${data.contactPhone}`,
      };
      for (const [name, value] of Object.entries(fields)) form.append(name, value);
      form.append('proofDocument', proofFile!, proofFile!.name);

      const result = await registerCompany(form);
      if (!result.ok) {
        setSubmitting(false);
        showSignUpError(result.error);
        return;
      }

      await finishAuth();
      showToast(
        'Registration submitted. Your company is pending until an administrator approves it.',
        'success',
        8000,
      );
    } catch {
      setSubmitting(false);
      setBanner({ type: 'banner', kind: 'generic', message: GENERIC_ERROR });
    }
  }

  return (
    <AuthShell
      cardClassName="max-w-2xl"
      headerAside={
        <p className="text-sm text-base-content/65">
          Already registered?{' '}
          <Link
            href="/login?from=company"
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <BackToBuyerLink />
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Register your real estate company
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-base-content/65 sm:text-base">
        Create your company account and submit your proof of registration.
        Your company stays{' '}
        <strong className="font-semibold text-base-content">Pending</strong>{' '}
        until a HomeBridge admin reviews it.
      </p>

      <form noValidate onSubmit={handleSubmit} className="mt-7 grid gap-7">
        {banner && (
          <FormBanner title={banner.message}>
            {banner.kind === 'email-in-use' && (
              <>
                <Link
                  href={`/login?from=company&email=${encodeURIComponent(values.email.trim())}`}
                  className="font-semibold text-error underline"
                >
                  Sign in instead
                </Link>{' '}
                or use another email.
              </>
            )}
          </FormBanner>
        )}

        {/* Section 1: Account owner */}
        <section aria-labelledby="company-account-heading" className="grid gap-4">
          <div className="border-b border-base-content/10 pb-3">
            <h2
              id="company-account-heading"
              className="text-base font-bold text-base-content"
            >
              Your account
            </h2>
            <p className="mt-0.5 text-xs text-base-content/60">
              You manage the company on HomeBridge and sign in with this email.
            </p>
          </div>

          <div className="grid items-start gap-4 sm:grid-cols-2">
            <AuthField
              id={fieldId('firstName')}
              label={<Required>First name</Required>}
              autoComplete="given-name"
              value={values.firstName}
              error={errors.firstName}
              readOnly={submitting}
              onChange={(e) => updateField('firstName', e.target.value)}
            />
            <AuthField
              id={fieldId('lastName')}
              label={<Required>Last name</Required>}
              autoComplete="family-name"
              value={values.lastName}
              error={errors.lastName}
              readOnly={submitting}
              onChange={(e) => updateField('lastName', e.target.value)}
            />
          </div>

          <div className="grid items-start gap-4 sm:grid-cols-2">
            <AuthField
              id={fieldId('email')}
              label={<Required>Email</Required>}
              type="email"
              inputMode="email"
              autoComplete="email"
              leading={
                <Icon
                  name="mail"
                  size={17}
                  className="shrink-0 text-base-content/60"
                />
              }
              placeholder="name@company.et"
              value={values.email}
              error={errors.email}
              invalid={banner?.kind === 'email-in-use'}
              readOnly={submitting}
              onChange={(e) => updateField('email', e.target.value)}
            />
            <AuthField
              id={fieldId('phone')}
              label={<Required>Mobile number</Required>}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              leading={<PhonePrefix />}
              placeholder="91 234 5678"
              value={values.phone}
              error={errors.phone}
              readOnly={submitting}
              onChange={(e) => updateField('phone', e.target.value)}
            />
          </div>

          <PasswordField
            id={fieldId('password')}
            label={<Required>Password</Required>}
            autoComplete="new-password"
            value={values.password}
            error={errors.password}
            hint={errors.password ? undefined : PASSWORD_MESSAGE}
            readOnly={submitting}
            onChange={(e) => updateField('password', e.target.value)}
          />
        </section>

        {/* Section 2: Company Details */}
        <section aria-labelledby="company-details-heading" className="grid gap-4">
          <div className="border-b border-base-content/10 pb-3">
            <h2
              id="company-details-heading"
              className="text-base font-bold text-base-content"
            >
              Company details
            </h2>
            <p className="mt-0.5 text-xs text-base-content/60">
              Legal name and registration number must match your Ethiopian
              business license.
            </p>
          </div>

          <div className="grid items-start gap-4 sm:grid-cols-2">
            <AuthField
              id={fieldId('legalName')}
              label={<Required>Legal company name</Required>}
              placeholder="e.g. Abyssinia Prime Real Estate PLC"
              autoComplete="organization"
              value={values.legalName}
              error={errors.legalName}
              readOnly={submitting}
              onChange={(e) => updateField('legalName', e.target.value)}
            />
            <AuthField
              id={fieldId('registrationNumber')}
              label={<Required>Registration number</Required>}
              placeholder="e.g. ET-AA-00412"
              hint={
                errors.registrationNumber
                  ? undefined
                  : 'Must be unique across HomeBridge.'
              }
              value={values.registrationNumber}
              error={errors.registrationNumber}
              readOnly={submitting}
              onChange={(e) =>
                updateField('registrationNumber', e.target.value)
              }
            />
          </div>

          <AuthField
            id={fieldId('address')}
            label={<Required>Business address</Required>}
            leading={
              <Icon
                name="map-pin"
                size={17}
                className="shrink-0 text-base-content/60"
              />
            }
            placeholder="e.g. Bole Medhanialem, House No. 204, Addis Ababa"
            autoComplete="street-address"
            value={values.address}
            error={errors.address}
            readOnly={submitting}
            onChange={(e) => updateField('address', e.target.value)}
          />

          <div className="grid items-start gap-4 sm:grid-cols-2">
            <AuthField
              id={fieldId('contactEmail')}
              label={<Required>Contact email</Required>}
              type="email"
              leading={
                <Icon
                  name="mail"
                  size={17}
                  className="shrink-0 text-base-content/60"
                />
              }
              placeholder="info@abyssiniaprime.et"
              hint={
                errors.contactEmail ? undefined : 'Buyers and agents see this.'
              }
              value={values.contactEmail}
              error={errors.contactEmail}
              readOnly={submitting}
              onChange={(e) => updateField('contactEmail', e.target.value)}
            />
            <AuthField
              id={fieldId('contactPhone')}
              label={<Required>Contact phone</Required>}
              type="tel"
              inputMode="tel"
              leading={<PhonePrefix />}
              placeholder="11 662 4890"
              value={values.contactPhone}
              error={errors.contactPhone}
              readOnly={submitting}
              onChange={(e) => updateField('contactPhone', e.target.value)}
            />
          </div>
        </section>

        {/* Section 3: Proof of Registration */}
        <section aria-labelledby="company-proof-heading" className="grid gap-4">
          <div className="border-b border-base-content/10 pb-3">
            <h2
              id="company-proof-heading"
              className="text-base font-bold text-base-content"
            >
              Proof of registration
            </h2>
            <p className="mt-0.5 text-xs text-base-content/60">
              Upload a clear copy of your commercial registration or trade
              license.
            </p>
          </div>

          <ProofPicker
            file={proofFile}
            error={errors.proof}
            dragging={dragging}
            disabled={submitting}
            inputRef={fileInputRef}
            onSelect={handleFileSelect}
            onClear={() => {
              setProofFile(null);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
            onDragChange={setDragging}
            onDrop={handleDrop}
          />
        </section>

        <div className="grid gap-1.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-base-content/80">
            <input
              id={fieldId('terms')}
              type="checkbox"
              className={`checkbox checkbox-sm checkbox-primary mt-0.5 ${errors.terms ? 'border-error' : ''}`}
              checked={values.terms}
              disabled={submitting}
              aria-invalid={errors.terms ? true : undefined}
              aria-describedby={errors.terms ? 'company-terms-message' : undefined}
              onChange={(e) => updateField('terms', e.target.checked)}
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
              , and confirm I can register this company.
            </span>
          </label>
          {errors.terms && (
            <p id="company-terms-message" className="text-sm text-error">
              {errors.terms}
            </p>
          )}
        </div>

        {/* Footer Submission Row */}
        <p className="flex min-w-0 flex-1 items-center gap-2 text-xs text-base-content/60">
          <Icon name="shield" size={15} className="shrink-0 text-primary" />
          <span>
            Status will be set to{' '}
            <strong className="text-base-content">Pending</strong>. You can
            follow the review on your verification page.
          </span>
        </p>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-base-content/10 pt-5">
          <AppButton
            type="submit"
            variant="primary"
            loading={submitting}
            className="ml-auto h-11 shrink-0 rounded-lg px-6 text-sm font-semibold shadow-none max-[520px]:w-full"
          >
            {submitting
              ? 'Creating your account…'
              : 'Submit Company Registration'}
          </AppButton>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-base-content/65">
        Joining a company as an agent?{' '}
        <Link
          href="/register/agent"
          className="font-semibold text-primary hover:underline"
        >
          Register as an agent
        </Link>
      </p>
    </AuthShell>
  );
}

export function Required({ children }: { children: string }) {
  return (
    <span>
      {children} <span className="text-error">*</span>
    </span>
  );
}

// Drop zone for the proof document. Also used on the
// verification page.
export function ProofPicker({
  file,
  error,
  dragging,
  disabled,
  inputRef,
  onSelect,
  onClear,
  onDragChange,
  onDrop,
}: {
  file: File | null;
  error?: string;
  dragging: boolean;
  disabled?: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onSelect: (file: File | null) => void;
  onClear: () => void;
  onDragChange: (dragging: boolean) => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
}) {
  const messageId = 'company-proof-message';
  return (
    <div className="grid gap-1.5">
      <label
        htmlFor="company-proof-input"
        className="text-sm font-medium text-base-content"
      >
        <Required>Proof-of-registration document</Required>
      </label>

      <input
        ref={inputRef}
        id="company-proof-input"
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="sr-only"
        tabIndex={-1}
        disabled={disabled}
        onChange={(event) => onSelect(event.target.files?.[0] ?? null)}
      />

      {file ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/35 bg-primary/5 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
              <Icon name="file-text" size={19} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-base-content">
                {file.name}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-success">
                <Icon name="check-circle" size={12} />
                Ready to upload · {formatBytes(file.size)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            aria-label="Remove proof document"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-base-content/60 hover:bg-base-200 hover:text-error"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      ) : (
        <div
          id="company-proof"
          role="button"
          tabIndex={0}
          aria-describedby={error ? messageId : undefined}
          aria-label="Upload proof-of-registration document"
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(event) => {
            if (disabled) return;
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            onDragChange(true);
          }}
          onDragLeave={() => onDragChange(false)}
          onDrop={onDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
            error
              ? 'border-error/60 bg-error/5'
              : dragging
                ? 'border-primary bg-primary/10'
                : 'border-base-content/20 bg-base-200/40 hover:border-primary/50 hover:bg-primary/5'
          }`}
        >
          <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary">
            <Icon name="upload" size={21} />
          </span>
          <p className="mt-3 text-sm text-base-content/80">
            <span className="font-semibold text-primary">Choose a file</span>{' '}
            or drag and drop
          </p>
          <p className="mt-1 text-xs text-base-content/60">
            PDF, JPG, or PNG up to 10 MB
          </p>
        </div>
      )}

      {error && (
        <p id={messageId} className="text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}
