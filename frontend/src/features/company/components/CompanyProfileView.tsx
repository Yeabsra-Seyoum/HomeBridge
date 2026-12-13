'use client';

import { useState, type FormEvent } from 'react';
import { AppBadge } from '@/components/Blocks/Badge';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import { PhonePrefix } from '@/features/auth/components/PhonePrefix';
import {
  updateCompanyContactDetails,
  useCompanyStore,
} from '../lib/company-store';
import { companyContactSchema } from '../schemas/company';
import { VerificationStateBadge } from './StatusBadges';

function formatDisplayDate(iso?: string) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Africa/Addis_Ababa',
  }).format(new Date(iso));
}

export function CompanyProfileView() {
  const { profile } = useCompanyStore();
  const { showToast } = useToast();

  const [address, setAddress] = useState(profile.address);
  const [contactEmail, setContactEmail] = useState(profile.contactEmail);
  const [contactPhone, setContactPhone] = useState(profile.contactPhone);
  const [errors, setErrors] = useState<
    Partial<Record<'address' | 'contactEmail' | 'contactPhone', string>>
  >({});
  const [saving, setSaving] = useState(false);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = companyContactSchema.safeParse({
      address,
      contactEmail,
      contactPhone,
    });
    if (!parsed.success) {
      const nextErrors: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof typeof errors;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    updateCompanyContactDetails({
      address: parsed.data.address,
      contactEmail: parsed.data.contactEmail,
      contactPhone: parsed.data.contactPhone,
    });
    setSaving(false);
    showToast('Company contact details updated.', 'success');
  }

  return (
    <div className="grid max-w-[960px] gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
            Company Profile
          </h1>
          <p className="mt-1 text-sm text-base-content/60">
            Verified legal registration details, proof document, and company
            contact information.
          </p>
        </div>

        <VerificationStateBadge
          state={profile.verificationState}
          labelOverride={
            profile.verificationState === 'APPROVED'
              ? 'Approved Company'
              : undefined
          }
          size="md"
        />
      </div>

      {/* Card 1: Legal & verification details */}
      <AppBox
        bordered
        radius="xl"
        padding={6}
        className="border-base-content/10 shadow-xs"
      >
        <div className="border-b border-base-content/10 pb-4">
          <h2 className="text-base font-bold text-base-content">
            Legal &amp; verification details
          </h2>
          <p className="mt-1 text-xs text-base-content/60">
            Verified by HomeBridge Admin. These fields appear to agents
            selecting your company during registration.
          </p>
        </div>

        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-base-content/55">
              Legal company name
            </dt>
            <dd className="mt-1 text-sm font-semibold text-base-content">
              {profile.legalName}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-base-content/55">
              Registration number
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-base-content">
              {profile.registrationNumber}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-base-content/55">
              Verification status
            </dt>
            <dd className="mt-1.5">
              <VerificationStateBadge state={profile.verificationState} />
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-base-content/55">
              {profile.verificationState === 'APPROVED'
                ? 'Approved on'
                : 'Submitted on'}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-base-content">
              {formatDisplayDate(
                profile.verificationState === 'APPROVED'
                  ? profile.decidedAt
                  : profile.submittedAt,
              )}
            </dd>
          </div>
        </dl>

        {/* Proof of registration document */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-base-content/10 bg-base-200/50 p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Icon name="file-text" size={19} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-base-content">
                {profile.proofDocumentName}
              </p>
              <p className="text-xs text-base-content/55">
                Proof-of-registration document · {profile.proofDocumentSize}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profile.verificationState === 'APPROVED' && (
              <AppBadge
                tone="green"
                size="sm"
                icon={<Icon name="check-circle" size={12} />}
              >
                Verified
              </AppBadge>
            )}
            <AppButton
              variant="secondary"
              size="sm"
              className="gap-1.5 rounded-lg"
              onClick={() => setDocPreviewOpen(true)}
            >
              <Icon name="eye" size={14} />
              View
            </AppButton>
          </div>
        </div>
      </AppBox>

      {/* Card 2: Business & contact information */}
      <AppBox
        bordered
        radius="xl"
        padding={6}
        className="border-base-content/10 shadow-xs"
      >
        <div className="border-b border-base-content/10 pb-4">
          <h2 className="text-base font-bold text-base-content">
            Business &amp; contact information
          </h2>
          <p className="mt-1 text-xs text-base-content/60">
            Keep your office address and contact channels up to date for agents
            and HomeBridge support.
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="mt-5 grid gap-4">
          <AppInput
            label={
              <span>
                Business address <span className="text-error">*</span>
              </span>
            }
            block
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              if (errors.address)
                setErrors((curr) => ({ ...curr, address: undefined }));
            }}
            error={Boolean(errors.address)}
            errorMessage={errors.address}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <AppInput
              label={
                <span>
                  Contact email <span className="text-error">*</span>
                </span>
              }
              type="email"
              block
              value={contactEmail}
              onChange={(event) => {
                setContactEmail(event.target.value);
                if (errors.contactEmail)
                  setErrors((curr) => ({ ...curr, contactEmail: undefined }));
              }}
              error={Boolean(errors.contactEmail)}
              errorMessage={errors.contactEmail}
            />

            <div className="grid gap-1.5">
              <label
                htmlFor="company-contact-phone"
                className="text-sm font-medium text-base-content"
              >
                Contact phone <span className="text-error">*</span>
              </label>
              <div
                className={`flex h-12 items-center gap-2.5 rounded-lg border bg-base-100 px-3 transition-shadow focus-within:ring-1 ${
                  errors.contactPhone
                    ? 'border-error focus-within:ring-error/20'
                    : 'border-base-content/20 focus-within:border-primary focus-within:ring-primary/20'
                }`}
              >
                <PhonePrefix />
                <input
                  id="company-contact-phone"
                  type="tel"
                  inputMode="tel"
                  value={contactPhone}
                  onChange={(event) => {
                    setContactPhone(event.target.value);
                    if (errors.contactPhone)
                      setErrors((curr) => ({
                        ...curr,
                        contactPhone: undefined,
                      }));
                  }}
                  aria-invalid={Boolean(errors.contactPhone) || undefined}
                  placeholder="11 662 4890"
                  className="min-w-0 flex-1 bg-transparent text-sm text-base-content outline-none placeholder:text-base-content/40"
                />
              </div>
              {errors.contactPhone && (
                <p className="text-xs text-error">{errors.contactPhone}</p>
              )}
            </div>
          </div>

          <div className="grid gap-1.5">
            <label
              htmlFor="company-login-email"
              className="flex items-center gap-1.5 text-sm font-medium text-base-content"
            >
              Account login email
              <Icon name="lock" size={12} className="text-base-content/45" />
            </label>
            <input
              id="company-login-email"
              type="email"
              readOnly
              disabled
              value={profile.accountLoginEmail}
              className="input input-bordered w-full cursor-not-allowed rounded-lg bg-base-200/70 text-sm text-base-content/65"
            />
          </div>

          <div className="mt-2 flex justify-end border-t border-base-content/10 pt-4">
            <AppButton
              type="submit"
              variant="primary"
              loading={saving}
              className="rounded-lg font-semibold"
            >
              Save Contact Details
            </AppButton>
          </div>
        </form>
      </AppBox>

      {/* Proof Document Viewer Modal */}
      <AppModal
        open={docPreviewOpen}
        onClose={() => setDocPreviewOpen(false)}
        title="Proof of Registration Document"
        subtitle={`${profile.legalName} · ${profile.registrationNumber}`}
        size="lg"
        actions={
          <AppButton
            variant="secondary"
            size="sm"
            onClick={() => setDocPreviewOpen(false)}
          >
            Close
          </AppButton>
        }
      >
        <div className="grid gap-4">
          <div className="flex items-center justify-between rounded-xl border border-base-content/10 bg-base-200/60 p-4">
            <div className="flex items-center gap-3">
              <Icon name="file-text" size={20} className="text-primary" />
              <div>
                <p className="text-sm font-semibold text-base-content">
                  {profile.proofDocumentName}
                </p>
                <p className="text-xs text-base-content/55">
                  Stored securely via private file reference (NFR-SEC-005) ·{' '}
                  {profile.proofDocumentSize}
                </p>
              </div>
            </div>
            <AppBadge
              tone="green"
              size="sm"
              icon={<Icon name="shield" size={12} />}
            >
              Verified
            </AppBadge>
          </div>

          <div className="rounded-xl border border-dashed border-base-content/20 bg-base-200/30 p-6 text-center">
            <p className="text-sm font-semibold text-base-content">
              Commercial Registration &amp; Trade License
            </p>
            <p className="mt-1 text-xs text-base-content/60">
              Document reference: <code>{profile.proofDocumentRef}</code>
            </p>
            <p className="mt-3 text-xs text-base-content/55">
              Signed preview URLs are generated on demand for authorized company
              owners and system administrators only.
            </p>
          </div>
        </div>
      </AppModal>
    </div>
  );
}
