'use client';

// Company verification queue. Tab counts come from the fetched rows (the
// page loads every state once so switching tabs never refetches), and each
// decision calls PATCH /admin/companies/:id/verify.
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import { verifyCompany } from '../api/actions';
import type { AdminCompanyRow } from '../api/admin';

type Tab = 'PENDING' | 'APPROVED' | 'REJECTED';
const TABS: { id: Tab; label: string }[] = [
  { id: 'PENDING', label: 'Pending' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
];

function parseTab(raw: string | null): Tab {
  return raw === 'APPROVED' || raw === 'REJECTED' ? raw : 'PENDING';
}

function formatDate(iso: string | null) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Addis_Ababa',
  }).format(new Date(iso));
}

export function AdminCompaniesView({ companies }: { companies: AdminCompanyRow[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<Tab>(parseTab(searchParams.get('tab')));
  const [search, setSearch] = useState('');
  const [rejectTarget, setRejectTarget] = useState<AdminCompanyRow | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [deciding, setDeciding] = useState(false);

  const counts = useMemo(
    () => ({
      PENDING: companies.filter((c) => c.verificationState === 'PENDING').length,
      APPROVED: companies.filter((c) => c.verificationState === 'APPROVED').length,
      REJECTED: companies.filter((c) => c.verificationState === 'REJECTED').length,
    }),
    [companies],
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter(
      (company) =>
        company.verificationState === activeTab &&
        (!q ||
          `${company.legalName} ${company.registrationNumber} ${company.ownerName} ${company.ownerEmail}`
            .toLowerCase()
            .includes(q)),
    );
  }, [companies, activeTab, search]);

  function handleTabChange(next: Tab) {
    setActiveTab(next);
    router.replace(`/admin/companies?tab=${next}`, { scroll: false });
  }

  async function approve(company: AdminCompanyRow) {
    if (deciding) return;
    setDeciding(true);
    const result = await verifyCompany({
      companyId: company.id,
      state: 'APPROVED',
    });
    setDeciding(false);
    if (result.ok) {
      showToast(`${company.legalName} approved.`, 'success');
      router.refresh();
    } else {
      showToast(result.message, 'error');
    }
  }

  async function submitRejection() {
    if (!rejectTarget || deciding) return;
    const trimmed = rejectReason.trim();
    if (trimmed.length < 5) {
      setReasonError('Enter a rejection reason of at least 5 characters.');
      return;
    }
    setDeciding(true);
    const result = await verifyCompany({
      companyId: rejectTarget.id,
      state: 'REJECTED',
      reason: trimmed,
    });
    setDeciding(false);
    if (result.ok) {
      showToast(`${rejectTarget.legalName} rejected.`, 'info');
      setRejectTarget(null);
      setRejectReason('');
      setReasonError(undefined);
      router.refresh();
    } else {
      showToast(result.message, 'error');
    }
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
          Company verification
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Approve registered companies so their agents and listings can go live.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Company verification groups"
          className="inline-flex rounded-xl border border-base-content/10 bg-base-100 p-1 shadow-xs"
        >
          {TABS.map(({ id, label }) => {
            const selected = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleTabChange(id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  selected
                    ? 'bg-primary/10 text-primary'
                    : 'text-base-content/65 hover:bg-base-200 hover:text-base-content'
                }`}
              >
                {label}
                <span className="ml-2 rounded-full bg-base-content/10 px-1.5 py-0.5 text-[11px] font-bold">
                  {counts[id]}
                </span>
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:w-64">
          <Icon
            name="search"
            size={15}
            className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-base-content/45"
          />
          <AppInput
            type="search"
            size="sm"
            radius="full"
            block
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search companies..."
            aria-label="Search companies"
            className="!pl-9"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <AppBox bordered radius="xl" padding={0} className="border-dashed border-base-content/15">
          <AppEmptyState
            icon={<Icon name="building" size={22} />}
            title={search ? 'No matching companies' : `No ${activeTab.toLowerCase()} companies`}
            description={
              activeTab === 'PENDING'
                ? 'New company registrations awaiting review appear here.'
                : 'Decisions you record appear in this tab.'
            }
          />
        </AppBox>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((company) => (
            <AppBox
              key={company.id}
              bordered
              radius="xl"
              padding={5}
              className="flex flex-col justify-between gap-4 border-base-content/10 shadow-xs"
            >
              <div>
                <h2 className="truncate text-[15px] font-bold text-base-content">
                  {company.legalName}
                </h2>
                <p className="mt-0.5 font-mono text-xs text-base-content/60">
                  {company.registrationNumber}
                </p>
                <dl className="mt-3 grid gap-2 text-xs text-base-content/75">
                  <div className="flex justify-between gap-3">
                    <dt className="text-base-content/55">Owner</dt>
                    <dd className="truncate text-right">{company.ownerName}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-base-content/55">Contact</dt>
                    <dd className="truncate text-right">{company.contactEmail}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-base-content/55">Phone</dt>
                    <dd className="truncate text-right">{company.contactPhone}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-base-content/55">Address</dt>
                    <dd className="text-right">{company.address}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-base-content/55">Proof of registration</dt>
                    <dd className="text-right">
                      {company.proofDocumentId ? (
                        <a
                          href={`/api/documents/${company.proofDocumentId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-primary hover:underline"
                        >
                          Open document
                        </a>
                      ) : (
                        'Not uploaded'
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-base-content/55">Agents · Listings</dt>
                    <dd className="text-right">
                      {company.agentsCount} · {company.listingsCount}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-base-content/55">
                      {company.verificationState === 'APPROVED' ? 'Approved' : 'Registered'}
                    </dt>
                    <dd className="text-right">
                      {formatDate(
                        company.verificationState === 'APPROVED'
                          ? company.decidedAt
                          : company.createdAt,
                      )}
                    </dd>
                  </div>
                </dl>
                {company.verificationState === 'REJECTED' && company.decisionReason ? (
                  <p className="mt-2 rounded-lg bg-error/10 px-3 py-2 text-xs text-error">
                    {company.decisionReason}
                  </p>
                ) : null}
              </div>
              {company.verificationState === 'PENDING' ? (
                <div className="grid grid-cols-2 gap-3 border-t border-base-content/10 pt-4">
                  <AppButton
                    variant="primary"
                    size="sm"
                    disabled={deciding}
                    onClick={() => void approve(company)}
                  >
                    Approve
                  </AppButton>
                  <AppButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setRejectTarget(company);
                      setRejectReason('');
                      setReasonError(undefined);
                    }}
                  >
                    Reject
                  </AppButton>
                </div>
              ) : null}
            </AppBox>
          ))}
        </div>
      )}

      <AppModal
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        title={`Reject ${rejectTarget?.legalName ?? ''}`}
      >
        <div className="grid gap-3">
          <AppInput
            label="Rejection reason"
            block
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
            error={Boolean(reasonError)}
            errorMessage={reasonError}
          />
          <div className="flex justify-end gap-2">
            <AppButton variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </AppButton>
            <AppButton variant="primary" disabled={deciding} onClick={() => void submitRejection()}>
              Reject company
            </AppButton>
          </div>
        </div>
      </AppModal>
    </div>
  );
}
