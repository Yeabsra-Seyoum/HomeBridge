'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AppBox } from '@/components/Blocks/Box';
import { Icon } from '@/components/ui/Icon';
import {
  setCompanyVerificationState,
  useCompanyStore,
} from '../lib/company-store';
import type { VerificationState } from '../types/company';
import { VerificationStateBadge } from './StatusBadges';

function formatDate(iso?: string) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Africa/Addis_Ababa',
  }).format(new Date(iso));
}

export function VerificationStatusView({
  forcedState,
}: {
  forcedState?: Extract<VerificationState, 'PENDING' | 'REJECTED'>;
}) {
  const searchParams = useSearchParams();
  const { profile } = useCompanyStore();

  const paramState = searchParams.get('state')?.toUpperCase();
  const initialPreview: 'PENDING' | 'REJECTED' =
    forcedState ??
    (paramState === 'PENDING'
      ? 'PENDING'
      : paramState === 'REJECTED'
        ? 'REJECTED'
        : profile.verificationState === 'PENDING'
          ? 'PENDING'
          : 'REJECTED');

  const [previewState, setPreviewState] = useState<'PENDING' | 'REJECTED'>(
    initialPreview,
  );

  const effectiveState = forcedState ?? previewState;
  const rejectionReason =
    profile.decisionReason ??
    'The uploaded trade license scan is illegible and missing the Ministry of Trade stamp. Please ensure all registration details and official stamps are clearly visible.';

  return (
    <div className="mx-auto w-full max-w-xl py-8 sm:py-12">
      <AppBox
        bordered
        radius="xl"
        padding={6}
        className="border-base-content/15 bg-base-100 shadow-sm sm:p-7"
      >
        {/* Top Row: Eyebrow, Title & State Switcher */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-base-content/10 pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-base-content/50">
              Company Verification
            </p>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-base-content">
              {profile.legalName}
            </h1>
          </div>

          {!forcedState && (
            <div
              role="group"
              aria-label="Preview verification state"
              className="inline-flex rounded-lg border border-base-content/10 bg-base-200 p-0.5 text-xs"
            >
              {(['REJECTED', 'PENDING'] as const).map((state) => (
                <button
                  key={state}
                  type="button"
                  onClick={() => {
                    setPreviewState(state);
                    setCompanyVerificationState(state);
                  }}
                  aria-pressed={effectiveState === state}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    effectiveState === state
                      ? 'bg-base-100 text-base-content shadow-xs'
                      : 'text-base-content/60 hover:text-base-content'
                  }`}
                >
                  {state === 'REJECTED' ? 'Rejected' : 'Pending'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Current status row */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-sm text-base-content/65">Current status</span>
          <VerificationStateBadge state={effectiveState} size="md" />
        </div>

        {/* Status Message Box */}
        {effectiveState === 'REJECTED' ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-error/40 bg-error/8 p-4 text-sm"
          >
            <p className="flex items-center gap-2 font-bold text-error">
              <Icon name="alert-triangle" size={16} className="shrink-0" />
              Reason from HomeBridge Admin
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-error/90">
              {rejectionReason}
            </p>
          </div>
        ) : (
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
              document ({profile.proofDocumentName}). You will receive full
              dashboard access once approved.
            </p>
          </div>
        )}

        {/* FR-004 Restricted Access Notice */}
        <div className="mt-3.5 flex items-start gap-3 rounded-xl border border-base-content/10 bg-base-200/70 p-4">
          <Icon
            name="lock"
            size={16}
            className="mt-0.5 shrink-0 text-base-content/55"
          />
          <div>
            <p className="text-xs font-bold text-base-content">
              Dashboard access is restricted
            </p>
            <p className="mt-1 text-xs leading-relaxed text-base-content/65">
              Agent approvals, company listings, and buyer chat actions remain
              locked while your company is{' '}
              {effectiveState === 'REJECTED' ? 'Rejected' : 'Pending'}. Contact{' '}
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

        {/* Footer Metadata */}
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-base-content/10 pt-4 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-base-content/55">Registration number</dt>
            <dd className="mt-1 font-mono font-semibold text-base-content">
              {profile.registrationNumber}
            </dd>
          </div>
          <div>
            <dt className="text-base-content/55">Submitted on</dt>
            <dd className="mt-1 font-semibold text-base-content">
              {formatDate(profile.submittedAt)}
            </dd>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <dt className="text-base-content/55">Proof document</dt>
            <dd className="mt-1 flex items-center gap-1 font-semibold text-base-content">
              <Icon name="file-text" size={12} className="shrink-0 text-primary" />
              <span className="truncate">{profile.proofDocumentName}</span>
            </dd>
          </div>
        </dl>

        {/* Prototype shortcut to preview approved company portal */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-base-content/10 pt-4 text-xs text-base-content/55">
          <span>Demo helper: preview approved company workspace</span>
          <Link
            href="/company"
            onClick={() => setCompanyVerificationState('APPROVED')}
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            Approve &amp; open dashboard
            <Icon name="arrow-right" size={13} />
          </Link>
        </div>
      </AppBox>
    </div>
  );
}
