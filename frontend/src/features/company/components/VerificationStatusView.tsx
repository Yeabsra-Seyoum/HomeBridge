'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { Icon } from '@/components/ui/Icon';
import { AuthField } from '@/features/auth/components/AuthField';
import { FormBanner } from '@/features/auth/components/FormBanner';
import { ROLE_HOME } from '@/features/auth/lib/role-home';
import {
  submitVerification,
  type VerificationStatus,
} from '../actions/verification';
import { validateProofFile } from '../schemas/company';
import { ProofPicker, Required } from './CompanyRegisterForm';
import { VerificationStateBadge } from './StatusBadges';

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Africa/Addis_Ababa',
  }).format(new Date(iso));
}

export function VerificationStatusView({
  status,
  errorMessage,
}: {
  status: VerificationStatus | null;
  errorMessage?: string;
}) {
  return (
    <div className="mx-auto w-full max-w-xl py-8 sm:py-12">
      <AppBox
        bordered
        radius="xl"
        padding={6}
        className="border-base-content/15 bg-base-100 shadow-sm sm:p-7"
      >
        {status?.verificationState ? (
          status.role === 'AGENT' ? (
            <AgentStatus status={status} />
          ) : (
            <CompanyStatus status={status} />
          )
        ) : (
          <LoadError message={errorMessage} />
        )}
      </AppBox>
    </div>
  );
}

function Header({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="border-b border-base-content/10 pb-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-base-content/50">
        {eyebrow}
      </p>
      <h1 className="mt-1 text-xl font-extrabold tracking-tight text-base-content">
        {title}
      </h1>
    </div>
  );
}

function CurrentStatus({ status }: { status: VerificationStatus }) {
  return (
    <div className="mt-5 flex items-center justify-between gap-3">
      <span className="text-sm text-base-content/65">Current status</span>
      <VerificationStateBadge state={status.verificationState!} size="md" />
    </div>
  );
}

function CompanyStatus({ status }: { status: VerificationStatus }) {
  const state = status.verificationState!;
  const company = status.company;
  const proof = status.proofDocument;
  const needsDocument = state === 'PENDING' && !proof;

  return (
    <>
      <Header
        eyebrow="Company Verification"
        title={company?.legalName ?? 'Your company'}
      />
      <CurrentStatus status={status} />

      {state === 'APPROVED' && (
        <SuccessBox
          title="Your company is verified"
          body="You can now approve your agents, publish listings and talk to buyers."
          href={ROLE_HOME.COMPANY}
          action="Open company dashboard"
        />
      )}

      {state === 'REJECTED' && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-error/40 bg-error/8 p-4 text-sm"
        >
          <p className="flex items-center gap-2 font-bold text-error">
            <Icon name="alert-triangle" size={16} className="shrink-0" />
            Reason from HomeBridge Admin
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-error/90">
            {status.decisionReason || 'No reason was given.'}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-base-content/75">
            Fix the problem and send your document again below.
          </p>
        </div>
      )}

      {needsDocument && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm"
        >
          <p className="flex items-center gap-2 font-bold text-amber-800 [[data-theme=dark]_&]:text-amber-300">
            <Icon name="upload" size={16} className="shrink-0" />
            We haven&apos;t received your proof document
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-base-content/75">
            Your account is ready, but the document didn&apos;t upload. Send it
            below so an admin can review your company.
          </p>
        </div>
      )}

      {state === 'PENDING' && proof && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm"
        >
          <p className="flex items-center gap-2 font-bold text-amber-800 [[data-theme=dark]_&]:text-amber-300">
            <Icon name="clock" size={16} className="shrink-0" />
            Verification review in progress
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-base-content/75">
            A HomeBridge administrator is reviewing your proof-of-registration
            document ({proof.name}). You will receive full dashboard access
            once approved.
          </p>
        </div>
      )}

      {(state === 'REJECTED' || needsDocument) && (
        <ResubmitForm
          registrationNumber={company?.registrationNumber ?? ''}
          submitLabel={
            state === 'REJECTED' ? 'Resubmit for review' : 'Send for review'
          }
        />
      )}

      {state !== 'APPROVED' && (
        <RestrictedNotice
          body={`Agent approvals, company listings, and buyer chat actions remain locked while your company is ${state === 'REJECTED' ? 'Rejected' : 'Pending'}.`}
        />
      )}

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-base-content/10 pt-4 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-base-content/55">Registration number</dt>
          <dd className="mt-1 break-all font-mono font-semibold text-base-content">
            {company?.registrationNumber ?? 'Not set'}
          </dd>
        </div>
        <div>
          <dt className="text-base-content/55">Reviewed on</dt>
          <dd className="mt-1 font-semibold text-base-content">
            {status.decidedAt ? formatDate(status.decidedAt) : 'Not reviewed yet'}
          </dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-base-content/55">Proof document</dt>
          <dd className="mt-1 flex min-w-0 items-center gap-1 font-semibold text-base-content">
            <Icon name="file-text" size={12} className="shrink-0 text-primary" />
            {proof?.url ? (
              <a
                href={proof.url}
                target="_blank"
                rel="noreferrer"
                className="truncate text-primary hover:underline"
              >
                {proof.name}
              </a>
            ) : (
              <span className="truncate">{proof?.name ?? 'Not uploaded'}</span>
            )}
          </dd>
        </div>
      </dl>
    </>
  );
}

function AgentStatus({ status }: { status: VerificationStatus }) {
  const state = status.verificationState!;
  const companyName = status.company?.legalName ?? 'your company';

  return (
    <>
      <Header eyebrow="Agent Verification" title={companyName} />
      <CurrentStatus status={status} />

      {state === 'APPROVED' && (
        <SuccessBox
          title="Your company confirmed you"
          body="You can now create listings and chat with buyers."
          href={ROLE_HOME.AGENT}
          action="Open agent dashboard"
        />
      )}

      {state === 'PENDING' && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm"
        >
          <p className="flex items-center gap-2 font-bold text-amber-800 [[data-theme=dark]_&]:text-amber-300">
            <Icon name="clock" size={16} className="shrink-0" />
            Waiting for {companyName}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-base-content/75">
            {companyName} has to confirm that you work there. Ask them to
            approve you from their Agents page.
          </p>
        </div>
      )}

      {state === 'REJECTED' && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-error/40 bg-error/8 p-4 text-sm"
        >
          <p className="flex items-center gap-2 font-bold text-error">
            <Icon name="alert-triangle" size={16} className="shrink-0" />
            Reason from {companyName}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-error/90">
            {status.decisionReason || 'No reason was given.'}
          </p>
        </div>
      )}

      {state !== 'APPROVED' && (
        <RestrictedNotice body="Creating listings and chatting with buyers stay locked until your company confirms you." />
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-base-content/10 pt-4 text-xs text-base-content/55">
        <span>
          {status.decidedAt ? (
            <>
              Reviewed on{' '}
              <span className="font-semibold text-base-content">
                {formatDate(status.decidedAt)}
              </span>
            </>
          ) : (
            'Not reviewed yet'
          )}
        </span>
        {state !== 'APPROVED' && (
          <Link
            href={ROLE_HOME.AGENT}
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            Back to my dashboard
            <Icon name="arrow-right" size={13} />
          </Link>
        )}
      </div>
    </>
  );
}

function SuccessBox({
  title,
  body,
  href,
  action,
}: {
  title: string;
  body: string;
  href: string;
  action: string;
}) {
  return (
    <div
      role="status"
      className="mt-4 rounded-xl border border-success/40 bg-success/10 p-4 text-sm"
    >
      <p className="flex items-center gap-2 font-bold text-success">
        <Icon name="check-circle" size={16} className="shrink-0" />
        {title}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-base-content/75">
        {body}
      </p>
      <Link
        href={href}
        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
      >
        {action}
        <Icon name="arrow-right" size={13} />
      </Link>
    </div>
  );
}

function RestrictedNotice({ body }: { body: string }) {
  return (
    <div className="mt-3.5 flex items-start gap-3 rounded-xl border border-base-content/10 bg-base-200/70 p-4">
      <Icon name="lock" size={16} className="mt-0.5 shrink-0 text-base-content/55" />
      <div>
        <p className="text-xs font-bold text-base-content">
          Dashboard access is restricted
        </p>
        <p className="mt-1 text-xs leading-relaxed text-base-content/65">
          {body} Contact{' '}
          <a
            href="mailto:support@homebridge.et"
            className="font-semibold text-base-content underline-offset-2 hover:underline"
          >
            support@homebridge.et
          </a>{' '}
          for assistance.
        </p>
      </div>
    </div>
  );
}

function LoadError({ message }: { message?: string }) {
  const router = useRouter();
  return (
    <div className="text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-error/10 text-error">
        <Icon name="alert-triangle" size={22} />
      </span>
      <h1 className="mt-4 text-lg font-bold text-base-content">
        We couldn&apos;t load your verification status
      </h1>
      <p className="mt-1.5 text-sm text-base-content/65">
        {message || 'Something went wrong on our side.'} Try again in a moment.
      </p>
      <AppButton
        type="button"
        variant="primary"
        onClick={() => router.refresh()}
        className="mt-5 h-10 rounded-lg px-5 text-sm font-semibold shadow-none"
      >
        Try again
      </AppButton>
    </div>
  );
}

function ResubmitForm({
  registrationNumber: initialNumber,
  submitLabel,
}: {
  registrationNumber: string;
  submitLabel: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [registrationNumber, setRegistrationNumber] = useState(initialNumber);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<{
    proof?: string;
    registrationNumber?: string;
  }>({});
  const [banner, setBanner] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  function select(next: File | null) {
    const error = validateProofFile(next);
    setFile(error ? null : next);
    setErrors((curr) => ({ ...curr, proof: error }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setBanner(undefined);

    const proofError = validateProofFile(file);
    const numberError =
      registrationNumber.trim().length < 3
        ? 'Enter the company registration number'
        : undefined;
    if (proofError || numberError) {
      setErrors({ proof: proofError, registrationNumber: numberError });
      return;
    }

    setSubmitting(true);
    const form = new FormData();
    form.append('file', file!);
    form.append('registrationNumber', registrationNumber.trim());
    try {
      const result = await submitVerification(form);
      if (!result.ok) {
        setSubmitting(false);
        if (result.field) setErrors({ [result.field]: result.message });
        else setBanner(result.message);
        return;
      }
      router.refresh();
    } catch {
      setSubmitting(false);
      setBanner("We couldn't send your document. Try again.");
    }
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="mt-4 grid gap-4 rounded-xl border border-base-content/10 p-4"
    >
      {banner && <FormBanner title={banner} />}
      <AuthField
        id="company-reg-number"
        label={<Required>Registration number</Required>}
        value={registrationNumber}
        error={errors.registrationNumber}
        readOnly={submitting}
        onChange={(e) => {
          setRegistrationNumber(e.target.value);
          setErrors((curr) => ({ ...curr, registrationNumber: undefined }));
        }}
      />
      <ProofPicker
        file={file}
        error={errors.proof}
        dragging={dragging}
        disabled={submitting}
        inputRef={inputRef}
        onSelect={select}
        onClear={() => {
          setFile(null);
          if (inputRef.current) inputRef.current.value = '';
        }}
        onDragChange={setDragging}
        onDrop={(event: DragEvent<HTMLDivElement>) => {
          event.preventDefault();
          setDragging(false);
          if (!submitting) select(event.dataTransfer.files?.[0] ?? null);
        }}
      />
      <AppButton
        type="submit"
        variant="primary"
        loading={submitting}
        className="h-11 rounded-lg px-6 text-sm font-semibold shadow-none"
      >
        {submitting ? 'Uploading your document…' : submitLabel}
      </AppButton>
    </form>
  );
}
