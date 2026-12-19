'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { AppSelect } from '@/components/Blocks/Selector';
import { AppTable, type AppTableColumn } from '@/components/Blocks/AppTable';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import { formatMoney } from '@/lib/format';
import {
  decideAgentStatus,
  deleteListing,
  submitListingForReview,
  updateCompanyListing,
} from '../api/actions';
import type { CompanyListing, ListingState } from '../types/company';
import { ListingStateBadge } from './StatusBadges';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PENDING_REVIEW', label: 'Pending Review' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'REJECTED', label: 'Rejected' },
];

function parseStatus(raw: string | null): string {
  if (
    raw === 'APPROVED' ||
    raw === 'PENDING_REVIEW' ||
    raw === 'DRAFT' ||
    raw === 'REJECTED'
  ) {
    return raw;
  }
  return 'ALL';
}

function pricePerSqmLabel(totalPrice: number, sizeM2: number): string {
  if (sizeM2 <= 0) return '—';
  const perSqm = totalPrice / sizeM2;
  return `${formatMoney(perSqm)} / m²`;
}

const FINISHING_OPTIONS = [
  { value: 'Raw', label: 'Raw' },
  { value: 'Semi-Finished', label: 'Semi-Finished' },
  { value: 'Fully Finished', label: 'Fully Finished' },
  { value: 'Luxury', label: 'Luxury' },
];

type EditDraft = {
  title: string;
  neighborhood: string;
  totalPrice: string;
  sizeM2: string;
  finishingLevel: string;
  paymentTerms: string;
};

export function CompanyListingsView({ listings }: { listings: CompanyListing[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStatus = parseStatus(searchParams.get('status'));
  const { showToast } = useToast();

  const [mutating, setMutating] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [agentFilter, setAgentFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [selectedListing, setSelectedListing] = useState<CompanyListing | null>(
    null,
  );
  const [editingListing, setEditingListing] = useState<CompanyListing | null>(
    null,
  );
  const [editDraft, setEditDraft] = useState<EditDraft>({
    title: '',
    neighborhood: '',
    totalPrice: '',
    sizeM2: '',
    finishingLevel: 'Fully Finished',
    paymentTerms: '',
  });
  const [editErrors, setEditErrors] = useState<
    Partial<Record<keyof EditDraft, string>>
  >({});
  const [deletingListing, setDeletingListing] = useState<CompanyListing | null>(
    null,
  );

  const agentOptions = useMemo(() => {
    const names = Array.from(new Set(listings.map((item) => item.agentName))).sort(
      (a, b) => a.localeCompare(b),
    );
    return [
      { value: 'ALL', label: 'All agents' },
      ...names.map((name) => ({ value: name, label: name })),
    ];
  }, [listings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((item) => {
      if (statusFilter !== 'ALL' && item.state !== (statusFilter as ListingState)) {
        return false;
      }
      if (agentFilter !== 'ALL' && item.agentName !== agentFilter) {
        return false;
      }
      if (
        q &&
        !`${item.title} ${item.neighborhood} ${item.city} ${item.agentName}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [listings, statusFilter, agentFilter, search]);

  function handleStatusChange(value: string) {
    setStatusFilter(value);
    setPage(0);
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'ALL') params.delete('status');
    else params.set('status', value);
    const qs = params.toString();
    router.replace(qs ? `/company/listings?${qs}` : '/company/listings', {
      scroll: false,
    });
  }

  const pageRows = useMemo(
    () => filtered.slice(page * rowsPerPage, (page + 1) * rowsPerPage),
    [filtered, page, rowsPerPage],
  );

  function openEditModal(listing: CompanyListing) {
    setEditingListing(listing);
    setEditDraft({
      title: listing.title,
      neighborhood: listing.neighborhood,
      totalPrice: String(listing.totalPrice),
      sizeM2: String(listing.sizeM2),
      finishingLevel: listing.finishingLevel,
      paymentTerms: listing.paymentTerms,
    });
    setEditErrors({});
  }

  async function handleSaveEdit() {
    if (!editingListing) return;

    const nextErrors: Partial<Record<keyof EditDraft, string>> = {};
    const price = Number(editDraft.totalPrice);
    const size = Number(editDraft.sizeM2);

    if (editDraft.title.trim().length < 3) {
      nextErrors.title = 'Enter a listing title (at least 3 characters).';
    }
    if (!editDraft.neighborhood.trim()) {
      nextErrors.neighborhood = 'Enter a neighborhood.';
    }
    if (!Number.isFinite(price) || price <= 0) {
      nextErrors.totalPrice = 'Total price must be greater than zero.';
    }
    if (!Number.isFinite(size) || size <= 0) {
      nextErrors.sizeM2 = 'Size in m² must be greater than zero.';
    }
    if (!editDraft.paymentTerms.trim()) {
      nextErrors.paymentTerms = 'Payment terms are required.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setEditErrors(nextErrors);
      return;
    }

    if (!editingListing || mutating) return;
    setMutating(true);
    const result = await updateCompanyListing(editingListing.id, {
      title: editDraft.title,
      neighborhood: editDraft.neighborhood,
      totalPrice: price,
      sizeM2: size,
      finishingLevel: editDraft.finishingLevel,
      paymentTerms: editDraft.paymentTerms,
    });
    setMutating(false);
    if (result.ok) {
      showToast('Listing updated.', 'success');
      setEditingListing(null);
      router.refresh();
    } else {
      showToast(result.message, 'error');
    }
  }

  async function handleSubmitForReview(listing: CompanyListing) {
    if (mutating) return;
    setMutating(true);
    const result = await submitListingForReview(listing.id);
    setMutating(false);
    if (result.ok) {
      showToast(`"${listing.title}" sent for review.`, 'success');
      router.refresh();
    } else {
      showToast(result.message, 'error');
    }
  }

  async function handleConfirmDelete() {
    if (!deletingListing || mutating) return;
    setMutating(true);
    const result = await deleteListing(deletingListing.id);
    setMutating(false);
    if (result.ok) {
      showToast(`"${deletingListing.title}" removed.`, 'info');
      if (selectedListing?.id === deletingListing.id) setSelectedListing(null);
      setDeletingListing(null);
      router.refresh();
    } else {
      showToast(result.message, 'error');
    }
  }

  const columns: AppTableColumn<CompanyListing>[] = [
    {
      key: 'title',
      title: 'Property',
      render: (row) => (
        <div className="flex min-w-[230px] items-center gap-3">
          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-base-200">
            <Image
              src={row.imageUrl}
              alt={row.title}
              fill
              unoptimized
              sizes="64px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-base-content">
              {row.title}
            </p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-base-content/55">
              <Icon name="map-pin" size={11} className="shrink-0" />
              {row.neighborhood}, {row.city} · {row.sizeM2} m²
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'agentName',
      title: 'Responsible agent',
      render: (row) => (
        <span className="whitespace-nowrap text-sm text-base-content/85">
          {row.agentName}
        </span>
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
            {pricePerSqmLabel(row.totalPrice, row.sizeM2)}
          </p>
        </div>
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
      render: (row, index) => {
        const verticalPos = index === 0 ? 'tooltip-bottom' : 'tooltip-top';
        return (
          <div className="flex items-center justify-end gap-1">
            <span
              className={`tooltip ${verticalPos} before:text-[11px] before:font-medium`}
              data-tip="Inspect"
            >
              <button
                type="button"
                aria-label={`Inspect ${row.title}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedListing(row);
                }}
                className="grid size-8 place-items-center rounded-lg text-base-content/65 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Icon name="eye" size={16} />
              </button>
            </span>
            {row.state === 'DRAFT' || row.state === 'REJECTED' ? (
              <span
                className={`tooltip ${verticalPos} before:text-[11px] before:font-medium`}
                data-tip="Send for review"
              >
                <button
                  type="button"
                  aria-label={`Send ${row.title} for review`}
                  disabled={mutating}
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleSubmitForReview(row);
                  }}
                  className="grid size-8 place-items-center rounded-lg text-base-content/65 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Icon name="arrow-right" size={15} />
                </button>
              </span>
            ) : null}
            <span
              className={`tooltip ${verticalPos} before:text-[11px] before:font-medium`}
              data-tip="Edit"
            >
              <button
                type="button"
                aria-label={`Edit ${row.title}`}
                onClick={(event) => {
                  event.stopPropagation();
                  openEditModal(row);
                }}
                className="grid size-8 place-items-center rounded-lg text-base-content/65 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Icon name="pencil" size={15} />
              </button>
            </span>
            <span
              className="tooltip tooltip-left before:text-[11px] before:font-medium"
              data-tip="Delete"
            >
              <button
                type="button"
                aria-label={`Delete ${row.title}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setDeletingListing(row);
                }}
                className="grid size-8 place-items-center rounded-lg text-base-content/65 transition-colors hover:bg-error/10 hover:text-error focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Icon name="trash" size={15} />
              </button>
            </span>
          </div>
        );
      },
    },
  ];

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div>
        <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
          Company Listings
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          All property listings submitted by your approved agents. Only Approved
          listings are visible to buyers.
        </p>
      </div>

      {/* Filters bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="w-full sm:w-72">
          <div className="relative">
            <Icon
              name="search"
              size={14}
              className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-base-content/45"
            />
            <AppInput
              id="company-listings-search"
              type="search"
              size="sm"
              radius="full"
              block
              aria-label="Search property or area"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Search property or area..."
              className="!pl-9"
            />
          </div>
        </div>

        <div className="grid w-full grid-cols-2 items-center gap-2 sm:flex sm:w-auto sm:items-center sm:justify-end sm:gap-4">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <label
              htmlFor="company-listings-status"
              className="shrink-0 text-[11px] font-medium whitespace-nowrap text-base-content/70 sm:text-xs"
            >
              Status
            </label>
            <AppSelect
              id="company-listings-status"
              size="sm"
              value={statusFilter}
              onChange={(event) => handleStatusChange(event.target.value)}
              options={STATUS_OPTIONS}
              className="min-w-0 flex-1 sm:w-36 sm:flex-none"
            />
          </div>

          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <label
              htmlFor="company-listings-agent"
              className="shrink-0 text-[11px] font-medium whitespace-nowrap text-base-content/70 sm:text-xs"
            >
              <span className="sm:hidden">Agent</span>
              <span className="hidden sm:inline">Responsible agent</span>
            </label>
            <AppSelect
              id="company-listings-agent"
              size="sm"
              value={agentFilter}
              onChange={(event) => {
                setAgentFilter(event.target.value);
                setPage(0);
              }}
              options={agentOptions}
              className="min-w-0 flex-1 sm:w-44 sm:flex-none"
            />
          </div>
        </div>
      </div>


      {/* Listings Table */}
      <AppTable
        columns={columns}
        data={pageRows}
        rowKey="id"
        ariaLabel="Company listings overview"
        onRowClick={(row) => setSelectedListing(row)}
        emptyIcon={<Icon name="building" size={24} />}
        emptyMessage="No listings match these filters"
        emptyDescription="Try clearing the status or agent filter to view all company listings."
        pagination={{
          page,
          rowsPerPage,
          total: filtered.length,
          onPageChange: setPage,
          onRowsPerPageChange: (next) => {
            setRowsPerPage(next);
            setPage(0);
          },
        }}
        showPagination={filtered.length > 0}
      />

      {/* Listing inspection modal */}
      <AppModal
        open={Boolean(selectedListing)}
        onClose={() => setSelectedListing(null)}
        title={selectedListing?.title}
        subtitle={
          selectedListing
            ? `${selectedListing.neighborhood}, ${selectedListing.city} · ${selectedListing.propertyType}`
            : undefined
        }
        size="lg"
        actions={
          <AppButton
            variant="secondary"
            size="sm"
            onClick={() => setSelectedListing(null)}
          >
            Close
          </AppButton>
        }
      >
        {selectedListing && (
          <div className="grid gap-4">
            <div className="relative h-48 w-full overflow-hidden rounded-xl bg-base-200">
              <Image
                src={selectedListing.imageUrl}
                alt={selectedListing.title}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 600px"
                className="object-cover"
              />
              <div className="absolute top-3 right-3">
                <ListingStateBadge state={selectedListing.state} size="md" />
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-base-content/10 bg-base-200/40 p-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-base-content/55">Total price</dt>
                <dd className="mt-0.5 font-bold tabular-nums">
                  {formatMoney(selectedListing.totalPrice, selectedListing.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-base-content/55">Price / m²</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  {pricePerSqmLabel(
                    selectedListing.totalPrice,
                    selectedListing.sizeM2,
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-base-content/55">Size</dt>
                <dd className="mt-0.5 font-semibold">
                  {selectedListing.sizeM2} m²
                </dd>
              </div>
              <div>
                <dt className="text-xs text-base-content/55">Finishing</dt>
                <dd className="mt-0.5 font-semibold">
                  {selectedListing.finishingLevel}
                </dd>
              </div>
            </dl>

            <div className="grid gap-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-base-content/60">Responsible agent</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-base-content">
                  <Icon name="badge-check" size={15} className="text-primary" />
                  {selectedListing.agentName}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-base-content/60">Payment terms</span>
                <span className="font-medium text-base-content">
                  {selectedListing.paymentTerms}
                </span>
              </div>
            </div>

            {selectedListing.state === 'REJECTED' &&
              selectedListing.rejectionReason && (
                <div className="rounded-xl border border-error/25 bg-error/8 p-3.5 text-xs text-error">
                  <p className="font-bold">Admin review note</p>
                  <p className="mt-1 leading-relaxed">
                    {selectedListing.rejectionReason}
                  </p>
                </div>
              )}
          </div>
        )}
      </AppModal>

      {/* Edit Listing Modal */}
      <AppModal
        open={Boolean(editingListing)}
        onClose={() => setEditingListing(null)}
        title="Edit Listing"
        subtitle={
          editingListing
            ? `${editingListing.agentName} · ${editingListing.propertyType}`
            : undefined
        }
        size="lg"
        actions={
          <>
            <AppButton
              variant="secondary"
              size="sm"
              onClick={() => setEditingListing(null)}
            >
              Cancel
            </AppButton>
            <AppButton variant="primary" size="sm" onClick={handleSaveEdit}>
              Save Changes
            </AppButton>
          </>
        }
      >
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <AppInput
              label="Listing title"
              size="sm"
              block
              value={editDraft.title}
              error={Boolean(editErrors.title)}
              errorMessage={editErrors.title}
              onChange={(event) => {
                setEditDraft((d) => ({ ...d, title: event.target.value }));
                if (editErrors.title)
                  setEditErrors((e) => ({ ...e, title: undefined }));
              }}
            />
            <AppInput
              label="Neighborhood"
              size="sm"
              block
              value={editDraft.neighborhood}
              error={Boolean(editErrors.neighborhood)}
              errorMessage={editErrors.neighborhood}
              onChange={(event) => {
                setEditDraft((d) => ({
                  ...d,
                  neighborhood: event.target.value,
                }));
                if (editErrors.neighborhood)
                  setEditErrors((e) => ({ ...e, neighborhood: undefined }));
              }}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <AppInput
              label="Total price (ETB)"
              type="number"
              min={1}
              size="sm"
              block
              value={editDraft.totalPrice}
              error={Boolean(editErrors.totalPrice)}
              errorMessage={editErrors.totalPrice}
              onChange={(event) => {
                setEditDraft((d) => ({ ...d, totalPrice: event.target.value }));
                if (editErrors.totalPrice)
                  setEditErrors((e) => ({ ...e, totalPrice: undefined }));
              }}
            />
            <AppInput
              label="Size (m²)"
              type="number"
              min={1}
              size="sm"
              block
              value={editDraft.sizeM2}
              error={Boolean(editErrors.sizeM2)}
              errorMessage={editErrors.sizeM2}
              onChange={(event) => {
                setEditDraft((d) => ({ ...d, sizeM2: event.target.value }));
                if (editErrors.sizeM2)
                  setEditErrors((e) => ({ ...e, sizeM2: undefined }));
              }}
            />
            <AppSelect
              label="Finishing level"
              size="sm"
              block
              value={editDraft.finishingLevel}
              options={FINISHING_OPTIONS}
              onChange={(event) =>
                setEditDraft((d) => ({
                  ...d,
                  finishingLevel: event.target.value,
                }))
              }
            />
          </div>

          <div className="rounded-lg border border-base-content/10 bg-base-200/50 px-3.5 py-2.5 text-xs text-base-content/70">
            Derived price / m²:{' '}
            <strong className="tabular-nums text-base-content">
              {pricePerSqmLabel(
                Number(editDraft.totalPrice) || 0,
                Number(editDraft.sizeM2) || 0,
              )}
            </strong>
          </div>

          <AppInput
            label="Payment terms"
            size="sm"
            block
            value={editDraft.paymentTerms}
            error={Boolean(editErrors.paymentTerms)}
            errorMessage={editErrors.paymentTerms}
            onChange={(event) => {
              setEditDraft((d) => ({ ...d, paymentTerms: event.target.value }));
              if (editErrors.paymentTerms)
                setEditErrors((e) => ({ ...e, paymentTerms: undefined }));
            }}
          />
        </div>
      </AppModal>

      {/* Delete Confirmation Modal */}
      <AppModal
        open={Boolean(deletingListing)}
        onClose={() => setDeletingListing(null)}
        title="Delete listing?"
        subtitle={deletingListing?.title}
        size="sm"
        actions={
          <>
            <AppButton
              variant="secondary"
              size="sm"
              onClick={() => setDeletingListing(null)}
            >
              Cancel
            </AppButton>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="btn btn-error btn-sm rounded-lg text-white"
            >
              Delete
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-base-content/75">
          This will remove{' '}
          <strong className="text-base-content">
            {deletingListing?.title}
          </strong>{' '}
          from your company listings view.
        </p>
      </AppModal>
    </div>
  );
}
