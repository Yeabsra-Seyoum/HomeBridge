'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppTable, type AppTableColumn } from '@/components/Blocks/AppTable';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { AppSelect } from '@/components/Blocks/Selector';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import { formatMoney } from '@/lib/format';
import { useApiClient } from '@/providers/AuthProvider';
import {
  getAdminMetrics,
  listAdminCompanies,
  listAdminListings,
  reviewListing,
} from '../api/admin';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type {
  AdminCompany,
  AdminListing,
  AdminListingModerationFilter,
} from '../types/admin';
import {
  formatAdminDate,
  formatAdminDateTime,
  formatEnumLabel,
} from '../utils/formatters';
import { AdminAlertBanner } from './AdminAlertBanner';
import {
  ListingStateBadge,
  VerificationStateBadge,
} from './AdminStatusBadges';

const STATE_TABS: { id: AdminListingModerationFilter; label: string }[] = [
  { id: 'PENDING_REVIEW', label: 'Pending Review' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
];

function parseStateFilter(raw: string | null): AdminListingModerationFilter {
  if (raw === 'PENDING_REVIEW' || raw === 'APPROVED' || raw === 'REJECTED') {
    return raw;
  }
  return 'PENDING_REVIEW';
}

export function AdminListingsView() {
  const api = useApiClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [stateFilter, setStateFilter] = useState<AdminListingModerationFilter>(
    () => parseStateFilter(searchParams.get('state')),
  );
  const [companyIdFilter, setCompanyIdFilter] = useState(
    () => searchParams.get('companyId') ?? '',
  );
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 300);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [reloadKey, setReloadKey] = useState(0);

  const queryKey = `${page}:${rowsPerPage}:${stateFilter}:${companyIdFilter}:${debouncedSearch}:${reloadKey}`;
  const [listState, setListState] = useState<{
    settledKey: string | null;
    listings: AdminListing[];
    total: number;
    error: string | null;
  }>({
    settledKey: null,
    listings: [],
    total: 0,
    error: null,
  });

  const [counts, setCounts] = useState<Record<
    AdminListingModerationFilter,
    number
  > | null>(null);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);

  // Modals
  const [previewTarget, setPreviewTarget] = useState<AdminListing | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const [rejectTarget, setRejectTarget] = useState<AdminListing | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState<string | null>(
    null,
  );

  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const refreshData = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  // Load company list for optional companyId filter dropdown
  useEffect(() => {
    const controller = new AbortController();
    void listAdminCompanies(
      api,
      { verificationState: 'ALL', limit: 100 },
      controller.signal,
    ).then((res) => {
      if (controller.signal.aborted || !res.success) return;
      setCompanies(res.data.items);
    });
    return () => controller.abort();
  }, [api]);

  // Load counts for tab badges
  useEffect(() => {
    const controller = new AbortController();
    void getAdminMetrics(api, controller.signal).then((res) => {
      if (controller.signal.aborted || !res.success) return;
      setCounts({
        PENDING_REVIEW: res.data.listings.byState.PENDING_REVIEW ?? 0,
        APPROVED: res.data.listings.byState.APPROVED ?? 0,
        REJECTED: res.data.listings.byState.REJECTED ?? 0,
      });
    });
    return () => controller.abort();
  }, [api, reloadKey]);

  // Load listings moderation queue
  useEffect(() => {
    const controller = new AbortController();

    void listAdminListings(
      api,
      {
        page: page + 1,
        limit: rowsPerPage,
        state: stateFilter,
        companyId: companyIdFilter || undefined,
        search: debouncedSearch,
      },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        if (!res.success) {
          setListState({
            settledKey: queryKey,
            listings: [],
            total: 0,
            error: res.error.message,
          });
          return;
        }
        setListState({
          settledKey: queryKey,
          listings: res.data.items,
          total: res.data.total,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setListState({
          settledKey: queryKey,
          listings: [],
          total: 0,
          error: 'Failed to load listings.',
        });
      });

    return () => controller.abort();
  }, [
    api,
    page,
    rowsPerPage,
    stateFilter,
    companyIdFilter,
    debouncedSearch,
    queryKey,
  ]);

  const loading = listState.settledKey !== queryKey;
  const { listings, total, error: listError } = listState;

  const companyOptions = useMemo(() => {
    const sorted = [...companies].sort((a, b) =>
      a.legalName.localeCompare(b.legalName),
    );
    return [
      { value: '', label: 'All companies' },
      ...sorted.map((company) => ({
        value: company.id,
        label: company.legalName,
      })),
    ];
  }, [companies]);

  function syncUrl(nextState: AdminListingModerationFilter, nextCompanyId: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('state', nextState);
    if (nextCompanyId) params.set('companyId', nextCompanyId);
    else params.delete('companyId');
    router.replace(`/admin/listings?${params.toString()}`, { scroll: false });
  }

  function handleStateChange(nextState: AdminListingModerationFilter) {
    setStateFilter(nextState);
    setPage(0);
    syncUrl(nextState, companyIdFilter);
  }

  function handleCompanyChange(nextCompanyId: string) {
    setCompanyIdFilter(nextCompanyId);
    setPage(0);
    syncUrl(stateFilter, nextCompanyId);
  }

  function openPreviewModal(listing: AdminListing) {
    setActionError(null);
    setActiveImageIndex(0);
    setPreviewTarget(listing);
  }

  function openRejectModal(listing: AdminListing) {
    setActionError(null);
    setRejectReason('');
    setRejectReasonError(null);
    setRejectTarget(listing);
  }

  async function handleApproveListing(listing: AdminListing) {
    if (submitting) return;
    setSubmitting(true);
    setActionError(null);

    const res = await reviewListing(api, listing.id, { state: 'APPROVED' });
    setSubmitting(false);

    if (!res.success) {
      setActionError(res.error.message);
      showToast(res.error.message, 'error');
      // Open preview modal if error happened from quick table button so admin sees full context
      if (!previewTarget) {
        setActiveImageIndex(0);
        setPreviewTarget(listing);
      }
      if (res.error.code === 'CONFLICT') refreshData();
      return;
    }

    showToast(`"${listing.title}" is now approved and live.`, 'success');
    setPreviewTarget(null);
    refreshData();
  }

  async function handleConfirmReject() {
    if (!rejectTarget || submitting) return;
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectReasonError(
        'Please provide a rejection reason so the agent knows what to fix.',
      );
      return;
    }

    setSubmitting(true);
    setActionError(null);

    const res = await reviewListing(api, rejectTarget.id, {
      state: 'REJECTED',
      rejectionReason: trimmed,
    });
    setSubmitting(false);

    if (!res.success) {
      setActionError(res.error.message);
      showToast(res.error.message, 'error');
      if (res.error.code === 'CONFLICT') refreshData();
      return;
    }

    showToast(`"${rejectTarget.title}" has been rejected.`, 'info');
    setRejectTarget(null);
    setPreviewTarget(null);
    setRejectReason('');
    refreshData();
  }

  const columns: AppTableColumn<AdminListing>[] = [
    {
      key: 'title',
      title: 'Listing',
      render: (row) => {
        const thumb = row.images[0]?.fileRef;
        return (
          <div className="flex min-w-[240px] items-center gap-3">
            <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-base-200">
              {thumb ? (
                <Image
                  src={thumb}
                  alt={row.title}
                  fill
                  unoptimized
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <div className="grid size-full place-items-center text-base-content/35">
                  <Icon name="home" size={18} />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-base-content">
                {row.title}
              </p>
              <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-base-content/55">
                <Icon name="map-pin" size={11} className="shrink-0" />
                {row.subCity}, {row.city} · {row.bedrooms} bd · {row.sizeM2} m²
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'company',
      title: 'Company',
      render: (row) => (
        <div className="min-w-[150px]">
          <p className="text-xs font-semibold text-base-content">
            {row.company.legalName}
          </p>
          {row.company.verificationState && (
            <div className="mt-1">
              <VerificationStateBadge state={row.company.verificationState} />
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'agent',
      title: 'Agent',
      render: (row) => (
        <div className="min-w-[130px]">
          <p className="text-xs font-medium text-base-content">
            {row.agent.fullName}
          </p>
          {row.agent.verificationState ? (
            <div className="mt-1">
              <VerificationStateBadge state={row.agent.verificationState} />
            </div>
          ) : row.agent.phone ? (
            <p className="mt-0.5 text-[11px] text-base-content/55">
              {row.agent.phone}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'totalPrice',
      title: 'Price',
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-semibold tabular-nums text-base-content">
            {formatMoney(row.totalPrice, row.currency)}
          </p>
          <p className="text-xs tabular-nums text-base-content/55">
            {formatMoney(row.pricePerM2, row.currency)} / m²
          </p>
        </div>
      ),
    },
    {
      key: 'updatedAt',
      title: 'Submitted',
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-base-content/70">
          {formatAdminDate(row.updatedAt)}
        </span>
      ),
    },
    {
      key: 'state',
      title: 'Status',
      render: (row) => <ListingStateBadge state={row.state} />,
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
              openPreviewModal(row);
            }}
            aria-label={`Preview ${row.title}`}
            className="btn btn-xs btn-ghost gap-1 rounded-lg border border-base-content/15 text-xs font-medium text-base-content/80 hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          >
            <Icon name="eye" size={13} />
            Review
          </button>

          {row.state === 'PENDING_REVIEW' && (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={(event) => {
                  event.stopPropagation();
                  void handleApproveListing(row);
                }}
                aria-label={`Approve ${row.title}`}
                className="btn btn-xs gap-1 rounded-lg border border-success/40 bg-success/10 text-xs font-semibold text-success shadow-none hover:border-success hover:bg-success hover:text-white"
              >
                <Icon name="check" size={13} strokeWidth={2.4} />
                Approve
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={(event) => {
                  event.stopPropagation();
                  openRejectModal(row);
                }}
                aria-label={`Reject ${row.title}`}
                className="btn btn-xs gap-1 rounded-lg border border-error/40 bg-transparent text-xs font-semibold text-error shadow-none hover:border-error hover:bg-error/10"
              >
                <Icon name="close" size={13} strokeWidth={2.4} />
                Reject
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const previewImages = previewTarget?.images ?? [];
  const activeImage = previewImages[activeImageIndex]?.fileRef ?? null;

  const hasUnverifiedPublisher =
    Boolean(previewTarget) &&
    ((previewTarget?.company.verificationState &&
      previewTarget.company.verificationState !== 'APPROVED') ||
      (previewTarget?.agent.verificationState &&
        previewTarget.agent.verificationState !== 'APPROVED'));

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div>
        <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
          Listing Reviews
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Moderate property listings before they go live on the buyer
          marketplace. Both company and agent must be verified before approval.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Listing moderation status"
          className="inline-flex flex-wrap rounded-xl border border-base-content/10 bg-base-100 p-1 shadow-xs"
        >
          {STATE_TABS.map(({ id, label }) => {
            const selected = stateFilter === id;
            const badgeCount = counts ? counts[id] : undefined;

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
                      id === 'PENDING_REVIEW' && badgeCount > 0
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

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <AppSelect
            size="sm"
            aria-label="Filter by company"
            value={companyIdFilter}
            onChange={(event) => handleCompanyChange(event.target.value)}
            options={companyOptions}
            className="w-full sm:w-48"
          />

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
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setPage(0);
              }}
              placeholder="Search title or company..."
              aria-label="Search listings"
              className="!pl-9"
            />
          </div>
        </div>
      </div>

      {listError && (
        <AdminAlertBanner
          title="Could not load listings"
          message={listError}
          onRetry={refreshData}
        />
      )}

      {/* Moderation Queue Table */}
      <AppTable
        columns={columns}
        data={listings}
        rowKey="id"
        loading={loading}
        loadingRowCount={5}
        ariaLabel="Listing moderation queue"
        onRowClick={(row) => openPreviewModal(row)}
        emptyIcon={<Icon name="clipboard-list" size={24} />}
        emptyMessage={
          debouncedSearch || companyIdFilter
            ? 'No listings match these filters'
            : `No ${formatEnumLabel(stateFilter).toLowerCase()} listings`
        }
        emptyDescription={
          debouncedSearch || companyIdFilter
            ? 'Try clearing the company filter or search query.'
            : 'Listings in this moderation stage will appear here.'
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

      {/* Listing Preview & Moderation Modal */}
      <AppModal
        open={Boolean(previewTarget)}
        onClose={() => !submitting && setPreviewTarget(null)}
        title={previewTarget?.title}
        subtitle={
          previewTarget
            ? `${previewTarget.areaOrAddress}, ${previewTarget.subCity}, ${previewTarget.city} · ${formatEnumLabel(previewTarget.propertyType)}`
            : undefined
        }
        size="lg"
        actions={
          previewTarget && (
            <>
              <AppButton
                variant="secondary"
                size="sm"
                disabled={submitting}
                onClick={() => setPreviewTarget(null)}
              >
                Close
              </AppButton>
              {previewTarget.state === 'PENDING_REVIEW' && (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => openRejectModal(previewTarget)}
                    className="btn btn-sm rounded-lg border border-error/45 bg-transparent text-error shadow-none hover:border-error hover:bg-error/10"
                  >
                    Reject
                  </button>
                  <AppButton
                    variant="primary"
                    size="sm"
                    loading={submitting}
                    onClick={() => void handleApproveListing(previewTarget)}
                  >
                    Approve &amp; Publish
                  </AppButton>
                </>
              )}
            </>
          )
        }
      >
        {previewTarget && (
          <div className="grid gap-4">
            {actionError && (
              <AdminAlertBanner
                title="Moderation action blocked"
                message={actionError}
              />
            )}

            {hasUnverifiedPublisher && previewTarget.state === 'PENDING_REVIEW' && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 [[data-theme=dark]_&]:text-amber-300"
              >
                <Icon
                  name="alert-triangle"
                  size={16}
                  className="mt-0.5 shrink-0"
                />
                <p className="leading-relaxed">
                  <strong>Verification warning:</strong> Both the company and
                  assigned agent must be in <strong>Approved</strong> state
                  before this listing can be approved.
                </p>
              </div>
            )}

            {/* Photo Gallery */}
            <div className="grid gap-2">
              <div className="relative h-56 w-full overflow-hidden rounded-xl bg-base-200">
                {activeImage ? (
                  <Image
                    src={activeImage}
                    alt={previewTarget.title}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 640px"
                    className="object-cover"
                  />
                ) : (
                  <div className="grid size-full place-items-center text-xs text-base-content/50">
                    No photos uploaded
                  </div>
                )}
                <div className="absolute top-3 right-3">
                  <ListingStateBadge state={previewTarget.state} size="md" />
                </div>
              </div>

              {previewImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {previewImages.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                        idx === activeImageIndex
                          ? 'border-primary'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <Image
                        src={img.fileRef}
                        alt={`${previewTarget.title} photo ${idx + 1}`}
                        fill
                        unoptimized
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Key Facts */}
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-base-content/10 bg-base-200/40 p-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-base-content/55">Total Price</dt>
                <dd className="mt-0.5 font-bold tabular-nums">
                  {formatMoney(previewTarget.totalPrice, previewTarget.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-base-content/55">Price / m²</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  {formatMoney(previewTarget.pricePerM2, previewTarget.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-base-content/55">Size &amp; Layout</dt>
                <dd className="mt-0.5 font-semibold">
                  {previewTarget.sizeM2} m² · {previewTarget.bedrooms} bd /{' '}
                  {previewTarget.bathrooms} ba
                </dd>
              </div>
              <div>
                <dt className="text-xs text-base-content/55">Finishing</dt>
                <dd className="mt-0.5 font-semibold">
                  {formatEnumLabel(previewTarget.finishingLevel)}
                </dd>
              </div>
            </dl>

            {/* Description & Payment Terms */}
            <div className="grid gap-2 text-xs">
              <p className="font-semibold text-base-content">Description</p>
              <p className="leading-relaxed text-base-content/75">
                {previewTarget.description || 'No description provided.'}
              </p>
              <p className="mt-1 text-base-content/70">
                <span className="font-semibold text-base-content">
                  Payment terms:{' '}
                </span>
                {previewTarget.paymentTerms}
              </p>
            </div>

            {/* Publisher Info */}
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-base-content/10 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-base-content/55">
                    Company
                  </span>
                  {previewTarget.company.verificationState && (
                    <VerificationStateBadge
                      state={previewTarget.company.verificationState}
                    />
                  )}
                </div>
                <p className="mt-1 font-semibold text-base-content">
                  {previewTarget.company.legalName}
                </p>
                <p className="mt-0.5 text-base-content/60">
                  {previewTarget.company.contactEmail} ·{' '}
                  {previewTarget.company.contactPhone}
                </p>
              </div>

              <div className="rounded-xl border border-base-content/10 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-base-content/55">
                    Assigned Agent
                  </span>
                  {previewTarget.agent.verificationState && (
                    <VerificationStateBadge
                      state={previewTarget.agent.verificationState}
                    />
                  )}
                </div>
                <p className="mt-1 font-semibold text-base-content">
                  {previewTarget.agent.fullName}
                </p>
                <p className="mt-0.5 text-base-content/60">
                  {previewTarget.agent.phone || 'No phone on file'} · Submitted{' '}
                  {formatAdminDateTime(previewTarget.updatedAt)}
                </p>
              </div>
            </div>

            {previewTarget.state === 'REJECTED' &&
              previewTarget.rejectionReason && (
                <div className="rounded-xl border border-error/25 bg-error/8 p-3.5 text-xs text-error">
                  <p className="font-bold">Rejection reason</p>
                  <p className="mt-1 leading-relaxed">
                    {previewTarget.rejectionReason}
                  </p>
                </div>
              )}
          </div>
        )}
      </AppModal>

      {/* Reject Listing Modal */}
      <AppModal
        open={Boolean(rejectTarget)}
        onClose={() => !submitting && setRejectTarget(null)}
        title="Reject listing submission?"
        subtitle={
          rejectTarget
            ? `${rejectTarget.title} · ${rejectTarget.company.legalName}`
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
            <AdminAlertBanner title="Rejection failed" message={actionError} />
          )}
          <p className="text-xs leading-relaxed text-base-content/70">
            Provide clear feedback explaining why this listing was rejected. The
            agent will see this reason and can revise and resubmit the listing.
          </p>
          <div className="grid gap-1.5">
            <label
              htmlFor="listing-rejection-reason"
              className="text-sm font-medium text-base-content"
            >
              Rejection reason <span className="text-error">*</span>
            </label>
            <textarea
              id="listing-rejection-reason"
              rows={3}
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value);
                if (rejectReasonError) setRejectReasonError(null);
              }}
              placeholder="e.g. Photos do not match the listed square meterage or price terms are incomplete."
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
