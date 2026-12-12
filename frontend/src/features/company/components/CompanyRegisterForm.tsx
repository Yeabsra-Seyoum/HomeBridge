'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  FileText,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { useToast } from '@/components/Blocks/ToastNotification';
import { AuthField, PasswordField } from '@/features/auth/components/AuthField';
import { AuthLogo } from '@/features/auth/components/AuthLogo';
import { FormBanner } from '@/features/auth/components/FormBanner';
import { PhonePrefix } from '@/features/auth/components/PhonePrefix';
import { PASSWORD_MESSAGE } from '@/features/auth/schemas/register';
import { submitCompanyRegistration } from '../lib/company-store';
import {
  companyRegisterSchema,
  validateProofFile,
  type CompanyRegisterValues,
} from '../schemas/company';

type Field = keyof CompanyRegisterValues;

const INITIAL_VALUES: CompanyRegisterValues = {
  legalName: '',
  registrationNumber: '',
  address: '',
  contactEmail: '',
  contactPhone: '',
  loginEmail: '',
  password: '',
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function CompanyRegisterForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<CompanyRegisterValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofError, setProofError] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const [bannerError, setBannerError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  function updateField<K extends Field>(field: K, value: string) {
    setValues((curr) => ({ ...curr, [field]: value }));
    if (errors[field]) setErrors((curr) => ({ ...curr, [field]: undefined }));
  }

  function handleFileSelect(file: File | null) {
    const err = validateProofFile(file);
    if (err) {
      setProofFile(null);
      setProofError(err);
      return;
    }
    setProofFile(file);
    setProofError(undefined);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0] ?? null;
    handleFileSelect(dropped);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setBannerError(undefined);

    const parsed = companyRegisterSchema.safeParse(values);
    const fileError = validateProofFile(proofFile);

    if (!parsed.success || fileError) {
      const nextErrors: Partial<Record<Field, string>> = {};
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = issue.path[0] as Field;
          if (key && !nextErrors[key]) nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      setProofError(fileError);
      setBannerError(
        'Please complete all required company fields and upload a valid proof-of-registration document.',
      );
      return;
    }

    setSubmitting(true);
    submitCompanyRegistration({
      legalName: parsed.data.legalName,
      registrationNumber: parsed.data.registrationNumber,
      address: parsed.data.address,
      contactEmail: parsed.data.contactEmail,
      contactPhone: parsed.data.contactPhone,
      accountLoginEmail: parsed.data.loginEmail,
      proofDocumentName: proofFile!.name,
      proofDocumentSize: formatBytes(proofFile!.size),
    });

    showToast(
      'Company registration submitted. Verification status is now Pending.',
      'success',
    );
    router.push('/verification-status?state=PENDING');
  }

  return (
    <div className="flex min-h-screen flex-col bg-base-200/50 text-base-content">
      {/* Top header matching design */}
      <header className="border-b border-base-content/10 bg-base-100">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-content">
              <Building2 size={17} aria-hidden />
            </span>
            <AuthLogo size="sm" />
          </div>

          <p className="text-xs text-base-content/65 sm:text-sm">
            Already registered?{' '}
            <Link
              href="/login"
              className="font-semibold text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </header>

      {/* Main Centered Form */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6">
          <h1 className="text-[clamp(24px,3.2vw,32px)] font-extrabold tracking-tight text-base-content">
            Register your real estate company
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-base-content/65">
            Submit your business details and proof of registration for
            HomeBridge verification. New accounts start in{' '}
            <strong className="font-semibold text-base-content">Pending</strong>{' '}
            status until reviewed by an administrator.
          </p>
        </div>

        <AppBox
          bordered
          radius="xl"
          padding={6}
          className="border-base-content/10 bg-base-100 shadow-sm sm:p-8"
        >
          <form noValidate onSubmit={handleSubmit} className="grid gap-7">
            {bannerError && <FormBanner title={bannerError} />}

            {/* Section 1: Company Details */}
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

              <div className="grid gap-4 sm:grid-cols-2">
                <AuthField
                  id="company-legal-name"
                  label={
                    <span>
                      Legal company name <span className="text-error">*</span>
                    </span>
                  }
                  placeholder="e.g. Abyssinia Prime Real Estate PLC"
                  value={values.legalName}
                  error={errors.legalName}
                  onChange={(e) => updateField('legalName', e.target.value)}
                />
                <AuthField
                  id="company-reg-number"
                  label={
                    <span>
                      Registration number <span className="text-error">*</span>
                    </span>
                  }
                  placeholder="e.g. ET-AA-00412"
                  hint={
                    errors.registrationNumber
                      ? undefined
                      : 'Must be unique across HomeBridge.'
                  }
                  value={values.registrationNumber}
                  error={errors.registrationNumber}
                  onChange={(e) =>
                    updateField('registrationNumber', e.target.value)
                  }
                />
              </div>

              <AuthField
                id="company-address"
                label={
                  <span>
                    Business address <span className="text-error">*</span>
                  </span>
                }
                icon={MapPin}
                placeholder="e.g. Bole Medhanialem, House No. 204, Addis Ababa"
                value={values.address}
                error={errors.address}
                onChange={(e) => updateField('address', e.target.value)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <AuthField
                  id="company-contact-email"
                  label={
                    <span>
                      Contact email <span className="text-error">*</span>
                    </span>
                  }
                  type="email"
                  icon={Mail}
                  placeholder="info@abyssiniaprime.et"
                  value={values.contactEmail}
                  error={errors.contactEmail}
                  onChange={(e) => updateField('contactEmail', e.target.value)}
                />
                <AuthField
                  id="company-contact-phone"
                  label={
                    <span>
                      Contact phone <span className="text-error">*</span>
                    </span>
                  }
                  type="tel"
                  inputMode="tel"
                  leading={<PhonePrefix />}
                  placeholder="11 662 4890"
                  value={values.contactPhone}
                  error={errors.contactPhone}
                  onChange={(e) => updateField('contactPhone', e.target.value)}
                />
              </div>
            </section>

            {/* Section 2: Proof of Registration */}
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

              <div className="grid gap-1.5">
                <label className="text-sm font-medium text-base-content">
                  Proof-of-registration document{' '}
                  <span className="text-error">*</span>
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  className="sr-only"
                  aria-label="Upload proof-of-registration document"
                  onChange={(event) =>
                    handleFileSelect(event.target.files?.[0] ?? null)
                  }
                />

                {proofFile ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/35 bg-primary/5 px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
                        <FileText size={19} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-base-content">
                          {proofFile.name}
                        </p>
                        <p className="flex items-center gap-1.5 text-xs text-success">
                          <CheckCircle2 size={12} />
                          Ready to upload · {formatBytes(proofFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProofFile(null);
                        if (fileInputRef.current)
                          fileInputRef.current.value = '';
                      }}
                      aria-label="Remove proof document"
                      className="grid size-8 shrink-0 place-items-center rounded-lg text-base-content/60 hover:bg-base-200 hover:text-error"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                      proofError
                        ? 'border-error/60 bg-error/5'
                        : dragging
                          ? 'border-primary bg-primary/10'
                          : 'border-base-content/20 bg-base-200/40 hover:border-primary/50 hover:bg-primary/5'
                    }`}
                  >
                    <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary">
                      <UploadCloud size={21} />
                    </span>
                    <p className="mt-3 text-sm text-base-content/80">
                      <span className="font-semibold text-primary">
                        Choose a file
                      </span>{' '}
                      or drag and drop
                    </p>
                    <p className="mt-1 text-xs text-base-content/55">
                      PDF, JPG, or PNG up to 10 MB
                    </p>
                  </div>
                )}

                {proofError && (
                  <p className="text-xs text-error">{proofError}</p>
                )}
              </div>
            </section>

            {/* Section 3: Account Credentials */}
            <section
              aria-labelledby="company-credentials-heading"
              className="grid gap-4"
            >
              <div className="border-b border-base-content/10 pb-3">
                <h2
                  id="company-credentials-heading"
                  className="text-base font-bold text-base-content"
                >
                  Account credentials
                </h2>
                <p className="mt-0.5 text-xs text-base-content/60">
                  Used to sign in to check verification status and manage
                  agents.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <AuthField
                  id="company-login-email"
                  label={
                    <span>
                      Login email <span className="text-error">*</span>
                    </span>
                  }
                  type="email"
                  icon={Mail}
                  placeholder="admin@abyssiniaprime.et"
                  value={values.loginEmail}
                  error={errors.loginEmail}
                  onChange={(e) => updateField('loginEmail', e.target.value)}
                />
                <PasswordField
                  id="company-password"
                  label={
                    <span>
                      Password <span className="text-error">*</span>
                    </span>
                  }
                  icon={Lock}
                  placeholder="Minimum 8 characters"
                  hint={errors.password ? undefined : PASSWORD_MESSAGE}
                  value={values.password}
                  error={errors.password}
                  onChange={(e) => updateField('password', e.target.value)}
                />
              </div>
            </section>

            {/* Footer Submission Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-base-content/10 pt-5">
              <p className="flex items-center gap-2 text-xs text-base-content/60">
                <ShieldCheck size={15} className="shrink-0 text-primary" />
                <span>
                  Account status will be set to{' '}
                  <strong className="text-base-content">Pending</strong> until
                  approved.
                </span>
              </p>

              <AppButton
                type="submit"
                variant="primary"
                loading={submitting}
                className="h-11 rounded-lg px-6 text-sm font-semibold shadow-none max-[520px]:w-full"
              >
                Submit Company Registration
              </AppButton>
            </div>
          </form>
        </AppBox>

        <p className="mt-5 text-center text-xs text-base-content/55">
          Registering as an individual sales agent?{' '}
          <Link
            href="/register/agent"
            className="font-semibold text-primary hover:underline"
          >
            Agent registration
          </Link>
        </p>
      </main>
    </div>
  );
}
