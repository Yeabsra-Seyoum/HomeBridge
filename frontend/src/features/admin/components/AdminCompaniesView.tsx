'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppTable, type AppTableColumn } from '@/components/Blocks/AppTable';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import { useApiClient } from '@/providers/AuthProvider';
import {
  getAdminMetrics,
  getMediaAsset,
  listAdminCompanies,
  verifyCompany,
} from '../api/admin';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type {
  AdminCompany,
  CompanyVerificationFilter,
  MediaAssetDetail,
  VerificationState,
} from '../types/admin';
import {
  formatAdminDate,
  formatAdminDateTime,
  formatFileSize,
  isHttpOrRelativeUrl,
  isUuid,
} from '../utils/formatters';
import { AdminAlertBanner } from './AdminAlertBanner';
import { VerificationStateBadge } from './AdminStatusBadges';

const STATE_TABS: { id: CompanyVerificationFilter; label: string }[] = [
  { id: 'PENDING', label: 'Pending' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'ALL', label: 'All' },
];

function parseStateFilter(raw: string | null): CompanyVerificationFilter {
  if (
    raw === 'PENDING' ||
    raw === 'APPROVED' ||
    raw === 'REJECTED' ||
    raw === 'ALL'
  ) {
    return raw;
  }
  return 'PENDING';
}

export function AdminCompaniesView() {
  const api = useApiClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [stateFilter, setStateFilter] = useState<CompanyVerificationFilter>(() =>
    parseStateFilter(searchParams.get('state')),
  );
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 300);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [reloadKey, setReloadKey] = useState(0);

  const queryKey = `${page}:${rowsPerPage}:${stateFilter}:${debouncedSearch}:${reloadKey}`;
  const [listState, setListState] = useState<{
    settledKey: string | null;
    companies: AdminCompany[];
    total: number;
    error: string | null;
  }>({
    settledKey: null,
    companies: [],
    total: 0,
    error: null,
  });

  const [counts, setCounts] = useState<Record<VerificationState, number> | null>(
    null,
  );

  // Modals
  const [detailTarget, setDetailTarget] = useState<AdminCompany | null>(null);
  const mediaKey =
    detailTarget?.proofDocumentRef && isUuid(detailTarget.proofDocumentRef)
      ? detailTarget.proofDocumentRef
      : null;
  const [mediaState, setMediaState] = useState<{
    settledKey: string | null;
    asset: MediaAssetDetail | null;
    error: string | null;
  }>({
    settledKey: null,
    asset: null,
    error: null,
  });

  const [approveTarget, setApproveTarget] = useState<AdminCompany | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminCompany | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState<string | null>(
    null,
  );

  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const refreshData = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  // Load verification state counts for tab badges
  useEffect(() => {
    const controller = new AbortController();
    void getAdminMetrics(api, controller.signal).then((res) => {
      if (controller.signal.aborted || !res.success) return;
      setCounts(res.data.companies.byVerificationState);
    });
    return () => controller.abort();
  }, [api, reloadKey]);

  // Load paginated companies
  useEffect(() => {
    const controller = new AbortController();

    void listAdminCompanies(
      api,
      {
        page: page + 1,
        limit: rowsPerPage,
        verificationState: stateFilter,
        search: debouncedSearch,
      },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        if (!res.success) {
          setListState({
            settledKey: queryKey,
            companies: [],
            total: 0,
            error: res.error.message,
          });
          return;
        }
        setListState({
          settledKey: queryKey,
          companies: res.data.items,
          total: res.data.total,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setListState({
          settledKey: queryKey,
          companies: [],
          total: 0,
          error: 'Failed to load companies.',
        });
      });

    return () => controller.abort();
  }, [api, page, rowsPerPage, stateFilter, debouncedSearch, queryKey]);

  // Resolve MediaAsset proof document when detail modal opens
  useEffect(() => {
    if (!mediaKey) return;

    const controller = new AbortController();

    void getMediaAsset(api, mediaKey, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (!res.success) {
          setMediaState({
            settledKey: mediaKey,
            asset: null,
            error: res.error.message,
          });
          return;
        }
        setMediaState({
          settledKey: mediaKey,
          asset: res.data,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setMediaState({
          settledKey: mediaKey,
          asset: null,
          error: 'Could not load uploaded verification document.',
        });
      });

    return () => controller.abort();
  }, [api, mediaKey]);

  const loading = listState.settledKey !== queryKey;
  const { companies, total, error: listError } = listState;
  const mediaLoading = Boolean(mediaKey) && mediaState.settledKey !== mediaKey;
  const mediaAsset =
    mediaKey && mediaState.settledKey === mediaKey ? mediaState.asset : null;
  const mediaError =
    mediaKey && mediaState.settledKey === mediaKey ? mediaState.error : null;

  function handleStateChange(next: CompanyVerificationFilter) {
    setStateFilter(next);
    setPage(0);
    const params = new URLSearchParams(searchParams.toString());
    params.set('state', next);
    router.replace(`/admin/companies?${params.toString()}`, { scroll: false });
  }

  function openApproveModal(company: AdminCompany) {
    setActionError(null);
    setApproveTarget(company);
  }

  function openRejectModal(company: AdminCompany) {
    setActionError(null);
    setRejectReason('');
    setRejectReasonError(null);
    setRejectTarget(company);
  }

  async function handleConfirmApprove() {
    if (!approveTarget || submitting) return;
    setSubmitting(true);
    setActionError(null);

    const res = await verifyCompany(api, approveTarget.id, {
      state: 'APPROVED',
    });

    setSubmitting(false);

    if (!res.success) {
      const msg =
        res.error.code === 'CONFLICT'
          ? `${res.error.message} Refreshing the queue.`
          : res.error.message;
      setActionError(msg);
      showToast(msg, 'error');
      if (res.error.code === 'CONFLICT') refreshData();
      return;
    }

    showToast(`${approveTarget.legalName} has been approved.`, 'success');
    if (detailTarget?.id === res.data.id) setDetailTarget(res.data);
    setApproveTarget(null);
    refreshData();
  }

  async function handleConfirmReject() {
    if (!rejectTarget || submitting) return;
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectReasonError('Please provide a reason for rejecting this company.');
      return;
    }

    setSubmitting(true);
    setActionError(null);

    const res = await verifyCompany(api, rejectTarget.id, {
      state: 'REJECTED',
      reason: trimmed,
    });

    setSubmitting(false);

    if (!res.success) {
      const msg =
        res.error.code === 'CONFLICT'
          ? `${res.error.message} Refreshing the queue.`
          : res.error.message;
      setActionError(msg);
      showToast(msg, 'error');
      if (res.error.code === 'CONFLICT') refreshData();
      return;
    }

    showToast(
      rejectTarget.verificationState === 'APPROVED'
        ? `${rejectTarget.legalName} verification has been revoked.`
        : `${rejectTarget.legalName} has been rejected.`,
      'info',
    );
    if (detailTarget?.id === res.data.id) setDetailTarget(res.data);
    setRejectTarget(null);
    setRejectReason('');
    refreshData();
  }

  const columns: AppTableColumn<AdminCompany>[] = [
    {
      key: 'legalName',
      title: 'Company',
      render: (row) => (
        <div className="min-w-[220px]">
          <p className="font-semibold text-base-content">{row.legalName}</p>
          <p className="mt-0.5 text-xs text-base-content/55">
            Reg #{row.registrationNumber} · {row.address}
          </p>
        </div>
      ),
    },
    {
      key: 'submitter',
      title: 'Submitter & Contact',
      render: (row) => (
        <div className="min-w-[190px] text-xs">
          <p className="font-medium text-base-content">{row.user.fullName}</p>
          <p className="mt-0.5 text-base-content/60">{row.contactEmail}</p>
          <p className="text-base-content/50">{row.contactPhone}</p>
        </div>
      ),
    },
    {
      key: 'activity',
      title: 'Footprint',
      render: (row) => (
        <div className="whitespace-nowrap text-xs text-base-content/70">
          <span className="font-medium text-base-content">
            {row._count.agents}
          </span>{' '}
          {row._count.agents === 1 ? 'agent' : 'agents'} ·{' '}
          <span className="font-medium text-base-content">
            {row._count.listings}
          </span>{' '}
          {row._count.listings === 1 ? 'listing' : 'listings'}
        </div>
      ),
    },
    {
      key: 'createdAt',
      title: 'Submitted',
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-base-content/70">
          {formatAdminDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'verificationState',
      title: 'Status',
      render: (row) => (
        <VerificationStateBadge state={row.verificationState} />
      ),
    },
    {
      key: 'actions',
      title: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setDetailTarget(row);
            }}
            aria-label={`View details for ${row.legalName}`}
            className="btn btn-xs btn-ghost gap-1 rounded-lg border border-base-content/15 text-xs font-medium text-base-content/80 hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          >
            <Icon name="eye" size={13} />
            Details
          </button>

          {row.verificationState !== 'APPROVED' && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                openApproveModal(row);
              }}
              aria-label={`Approve ${row.legalName}`}
              className="btn btn-xs gap-1 rounded-lg border border-success/40 bg-success/10 text-xs font-semibold text-success shadow-none hover:border-success hover:bg-success hover:text-white"
            >
              <Icon name="check" size={13} strokeWidth={2.4} />
              Approve
            </button>
          )}

          {row.verificationState !== 'REJECTED' && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                openRejectModal(row);
              }}
              aria-label={`Reject ${row.legalName}`}
              className="btn btn-xs gap-1 rounded-lg border border-error/40 bg-transparent text-xs font-semibold text-error shadow-none hover:border-error hover:bg-error/10"
            >
              <Icon name="close" size={13} strokeWidth={2.4} />
              {row.verificationState === 'APPROVED' ? 'Revoke' : 'Reject'}
            </button>
          )}
        </div>
      ),
    },
  ];

  const proofRef = detailTarget?.proofDocumentRef ?? null;
  const totalCountAll = counts
    ? counts.PENDING + counts.APPROVED + counts.REJECTED
    : undefined;

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div>
        <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
          Company Verification
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Review registered real estate companies, inspect trade license proof,
          and approve or reject verification requests.
        </p>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Company verification state filter"
          className="inline-flex flex-wrap rounded-xl border border-base-content/10 bg-base-100 p-1 shadow-xs"
        >
          {STATE_TABS.map(({ id, label }) => {
            const selected = stateFilter === id;
            const badgeCount =
              id === 'ALL'
                ? totalCountAll
                : counts
                  ? counts[id]
                  : undefined;

            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleStateChange(id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  selected
                    ? 'bg-primary/10 text-primary'
                    : 'text-base-content/65 hover:bg-base-200 hover:text-base-content'
                }`}
              >
                <span>{label}</span>
                {badgeCount !== undefined && (
                  <span
                    className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                      id === 'PENDING' && badgeCount > 0
                        ? 'bg-amber-500/20 text-amber-700 [[data-theme=dark]_&]:text-amber-400'
                        : selected
                          ? 'bg-primary/20 text-primary'
                          : 'bg-base-content/10 text-base-content/60'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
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
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(0);
            }}
            placeholder="Search legal name, reg #, or email..."
            aria-label="Search companies"
            className="!pl-9"
          />
        </div>
      </div>

      {listError && (
        <AdminAlertBanner
          title="Could not load companies"
          message={listError}
          onRetry={refreshData}
        />
      )}

      {/* Companies Table */}
      <AppTable
        columns={columns}
        data={companies}
        rowKey="id"
        loading={loading}
        loadingRowCount={5}
        ariaLabel="Company verification requests"
        onRowClick={(row) => setDetailTarget(row)}
        emptyIcon={<Icon name="building" size={24} />}
        emptyMessage={
          debouncedSearch
            ? 'No matching companies found'
            : `No ${stateFilter === 'ALL' ? '' : `${stateFilter.toLowerCase()} `}companies`
        }
        emptyDescription={
          debouncedSearch
            ? 'Try adjusting your search query or switching verification tabs.'
            : 'Company verification submissions matching this filter will appear here.'
        }
        pagination={{
          page,
          rowsPerPage,
          total,
          onPageChange: setPage,
          onRowsPerPageChange: (next) => {
            setRowsPerPage(next);
            setPage(0);
          },
        }}
        showPagination={total > 0}
      />

      {/* View Details Modal */}
      <AppModal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.legalName}
        subtitle={
          detailTarget
            ? `Registration #${detailTarget.registrationNumber}`
            : undefined
        }
        size="lg"
        actions={
          detailTarget && (
            <>
              <AppButton
                variant="secondary"
                size="sm"
                onClick={() => setDetailTarget(null)}
              >
                Close
              </AppButton>
              {detailTarget.verificationState !== 'REJECTED' && (
                <button
                  type="button"
                  onClick={() => openRejectModal(detailTarget)}
                  className="btn btn-sm rounded-lg border border-error/45 bg-transparent text-error shadow-none hover:border-error hover:bg-error/10"
                >
                  {detailTarget.verificationState === 'APPROVED'
                    ? 'Revoke Verification'
                    : 'Reject'}
                </button>
              )}
              {detailTarget.verificationState !== 'APPROVED' && (
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={() => openApproveModal(detailTarget)}
                >
                  Approve Company
                </AppButton>
              )}
            </>
          )
        }
      >
        {detailTarget && (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-base-content/10 bg-base-200/40 px-4 py-3">
              <div>
                <p className="text-xs text-base-content/55">
                  Verification Status
                </p>
                <p className="mt-0.5 text-xs text-base-content/70">
                  Submitted {formatAdminDateTime(detailTarget.createdAt)}
                </p>
              </div>
              <VerificationStateBadge
                state={detailTarget.verificationState}
                size="md"
              />
            </div>

            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-base-content/10 p-3.5">
                <dt className="text-xs font-medium text-base-content/55">
                  Company Registration
                </dt>
                <dd className="mt-1.5 grid gap-1 text-xs text-base-content/85">
                  <p>
                    <span className="text-base-content/55">Address: </span>
                    {detailTarget.address}
                  </p>
                  <p>
                    <span className="text-base-content/55">Email: </span>
                    {detailTarget.contactEmail}
                  </p>
                  <p>
                    <span className="text-base-content/55">Phone: </span>
                    {detailTarget.contactPhone}
                  </p>
                  <p>
                    <span className="text-base-content/55">Footprint: </span>
                    {detailTarget._count.agents} agents ·{' '}
                    {detailTarget._count.listings} listings
                  </p>
                </dd>
              </div>

              <div className="rounded-xl border border-base-content/10 p-3.5">
                <dt className="text-xs font-medium text-base-content/55">
                  Account Submitter
                </dt>
                <dd className="mt-1.5 grid gap-1 text-xs text-base-content/85">
                  <p className="font-semibold text-base-content">
                    {detailTarget.user.fullName}
                  </p>
                  <p>{detailTarget.user.email}</p>
                  <p>{detailTarget.user.phone || 'No phone provided'}</p>
                  {detailTarget.decidedAt && (
                    <p className="mt-1 text-base-content/55">
                      Decided {formatAdminDateTime(detailTarget.decidedAt)}
                      {detailTarget.adminDecider
                        ? ` by ${detailTarget.adminDecider.fullName}`
                        : ''}
                    </p>
                  )}
                </dd>
              </div>
            </dl>

            {detailTarget.decisionReason && (
              <div className="rounded-xl border border-error/25 bg-error/8 p-3.5 text-xs text-error">
                <p className="font-bold">Recorded decision reason</p>
                <p className="mt-1 leading-relaxed">
                  {detailTarget.decisionReason}
                </p>
              </div>
            )}

            {/* Verification Document Preview / Link */}
            <div className="grid gap-2.5 rounded-xl border border-base-content/10 p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-base-content/65">
                  <Icon name="file-text" size={14} />
                  Verification Proof Document
                </h4>
                {proofRef && (
                  <span className="font-mono text-[11px] text-base-content/50">
                    {proofRef.length > 24
                      ? `${proofRef.slice(0, 12)}…${proofRef.slice(-8)}`
                      : proofRef}
                  </span>
                )}
              </div>

              {!proofRef ? (
                <p className="text-xs text-base-content/55">
                  No verification document was attached to this submission.
                </p>
              ) : isUuid(proofRef) ? (
                mediaLoading ? (
                  <div className="flex items-center gap-2 text-xs text-base-content/60">
                    <span className="loading loading-spinner loading-xs" />
                    Loading verification document...
                  </div>
                ) : mediaError ? (
                  <p className="text-xs text-error">{mediaError}</p>
                ) : mediaAsset ? (
                  <div className="grid gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-base-200/60 px-3 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-base-content">
                          {mediaAsset.originalName}
                        </p>
                        <p className="text-base-content/55">
                          {mediaAsset.mimeType} ·{' '}
                          {formatFileSize(mediaAsset.sizeBytes)}
                        </p>
                      </div>
                      {mediaAsset.url && (
                        <a
                          href={mediaAsset.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-xs btn-primary rounded-md no-underline"
                        >
                          Open Document
                        </a>
                      )}
                    </div>
                    {mediaAsset.url &&
                      mediaAsset.mimeType.startsWith('image/') && (
                        <div className="overflow-hidden rounded-lg border border-base-content/10 bg-base-200">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={mediaAsset.url}
                            alt={`${detailTarget.legalName} verification document`}
                            className="max-h-72 w-full object-contain"
                          />
                        </div>
                      )}
                  </div>
                ) : null
              ) : isHttpOrRelativeUrl(proofRef) ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-base-200/60 px-3 py-2.5 text-xs">
                  <span className="truncate text-base-content/80">
                    {proofRef}
                  </span>
                  <a
                    href={proofRef}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-xs btn-primary rounded-md no-underline"
                  >
                    Open Document
                  </a>
                </div>
              ) : (
                <div className="rounded-lg bg-base-200/60 px-3 py-2.5 text-xs text-base-content/75">
                  Document reference:{' '}
                  <code className="font-mono font-semibold">{proofRef}</code>
                </div>
              )}
            </div>
          </div>
        )}
      </AppModal>

      {/* Approve Confirmation Modal */}
      <AppModal
        open={Boolean(approveTarget)}
        onClose={() => !submitting && setApproveTarget(null)}
        title="Approve company verification?"
        subtitle={
          approveTarget
            ? `${approveTarget.legalName} · Reg #${approveTarget.registrationNumber}`
            : undefined
        }
        size="sm"
        actions={
          <>
            <AppButton
              variant="secondary"
              size="sm"
              disabled={submitting}
              onClick={() => setApproveTarget(null)}
            >
              Cancel
            </AppButton>
            <AppButton
              variant="primary"
              size="sm"
              loading={submitting}
              onClick={() => void handleConfirmApprove()}
            >
              Confirm Approval
            </AppButton>
          </>
        }
      >
        <div className="grid gap-3">
          {actionError && (
            <AdminAlertBanner
              title="Approval failed"
              message={actionError}
            />
          )}
          <p className="text-sm leading-relaxed text-base-content/75">
            Approving{' '}
            <strong className="text-base-content">
              {approveTarget?.legalName}
            </strong>{' '}
            allows the company to verify its agents and publish property
            listings for moderation. This decision is recorded in the audit log.
          </p>
        </div>
      </AppModal>

      {/* Reject / Revoke Modal */}
      <AppModal
        open={Boolean(rejectTarget)}
        onClose={() => !submitting && setRejectTarget(null)}
        title={
          rejectTarget?.verificationState === 'APPROVED'
            ? 'Revoke & reject company?'
            : 'Reject company verification?'
        }
        subtitle={
          rejectTarget
            ? `${rejectTarget.legalName} (${rejectTarget.contactEmail})`
            : undefined
        }
        size="md"
        actions={
          <>
            <AppButton
              variant="secondary"
              size="sm"
              disabled={submitting}
              onClick={() => setRejectTarget(null)}
            >
              Cancel
            </AppButton>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmReject()}
              className="btn btn-error btn-sm rounded-lg text-white"
            >
              {submitting && (
                <span className="loading loading-spinner loading-xs" />
              )}
              Confirm Rejection
            </button>
          </>
        }
      >
        <div className="grid gap-3">
          {actionError && (
            <AdminAlertBanner
              title="Rejection failed"
              message={actionError}
            />
          )}
          <p className="text-xs leading-relaxed text-base-content/70">
            {rejectTarget?.verificationState === 'APPROVED'
              ? 'This company is currently approved. Rejecting it will revoke verification and prevent new listing approvals until re-verified.'
              : 'Provide a clear reason for rejecting this verification request. This reason is logged in the audit trail and shown to the company.'}
          </p>

          <div className="grid gap-1.5">
            <label
              htmlFor="company-rejection-reason"
              className="text-sm font-medium text-base-content"
            >
              Rejection reason <span className="text-error">*</span>
            </label>
            <textarea
              id="company-rejection-reason"
              rows={3}
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value);
                if (rejectReasonError) setRejectReasonError(null);
              }}
              placeholder="e.g. Trade license document is expired or illegible."
              aria-invalid={Boolean(rejectReasonError) || undefined}
              className={`textarea textarea-bordered w-full rounded-lg bg-base-100 text-sm focus:outline-none ${
                rejectReasonError
                  ? 'border-error focus:border-error'
                  : 'border-base-content/20 focus:border-primary'
              }`}
            />
            {rejectReasonError && (
              <p className="text-xs text-error">{rejectReasonError}</p>
            )}
          </div>
        </div>
      </AppModal>
    </div>
  );
}
