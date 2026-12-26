'use client';

// The signed-in agent's listings across every state, with edit, submit for
// review and delete. Only draft and rejected listings can be changed (SRS
// OQ-07).
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppButton } from '@/components/Blocks/Button';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { AppInput } from '@/components/Blocks/Input';
import { AppTable, type AppTableColumn } from '@/components/Blocks/AppTable';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import { formatMoney } from '@/lib/format';
import {
  deleteListing,
  submitListingForReview,
} from '@/features/listings/api/actions';
import type { CompanyListing, ListingState } from '@/features/company/types/company';
import {
  ListingStateBadge,
} from '@/features/company/components/StatusBadges';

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

export function AgentListingsView({ listings }: { listings: CompanyListing[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>(
    parseStatus(searchParams.get('status')),
  );
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [mutating, setMutating] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((item) => {
      if (
        statusFilter !== 'ALL' &&
        item.state !== (statusFilter as ListingState)
      ) {
        return false;
      }
      if (
        q &&
        !`${item.title} ${item.neighborhood} ${item.city}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [listings, statusFilter, search]);

  const pageRows = useMemo(
    () => filtered.slice(page * rowsPerPage, (page + 1) * rowsPerPage),
    [filtered, page, rowsPerPage],
  );

  function handleStatusChange(value: string) {
    setStatusFilter(value);
    setPage(0);
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'ALL') params.delete('status');
    else params.set('status', value);
    const qs = params.toString();
    router.replace(qs ? `/agent/listings?${qs}` : '/agent/listings', {
      scroll: false,
    });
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

  async function handleDelete(listing: CompanyListing) {
    if (mutating) return;
    setMutating(true);
    const result = await deleteListing(listing.id);
    setMutating(false);
    if (result.ok) {
      showToast(`"${listing.title}" removed.`, 'info');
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
            <p className="truncate font-semibold text-base-content">{row.title}</p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-base-content/55">
              <Icon name="map-pin" size={11} className="shrink-0" />
              {row.neighborhood}, {row.city} · {row.sizeM2} m²
            </p>
            {row.state === 'REJECTED' && row.rejectionReason ? (
              <p className="mt-1 line-clamp-2 text-xs text-error">
                {row.rejectionReason}
              </p>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: 'totalPrice',
      title: 'Price',
      render: (row) => (
        <span className="whitespace-nowrap font-semibold tabular-nums text-base-content">
          {formatMoney(row.totalPrice, row.currency)}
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
        <div className="flex items-center justify-end gap-2">
          {row.state === 'DRAFT' || row.state === 'REJECTED' ? (
            <>
              <AppButton
                variant="secondary"
                size="sm"
                href={`/agent/listings/${row.id}/edit`}
              >
                Edit
              </AppButton>
              <AppButton
                variant="secondary"
                size="sm"
                disabled={mutating}
                onClick={() => void handleSubmitForReview(row)}
              >
                Send for review
              </AppButton>
            </>
          ) : null}
          <AppButton
            variant="secondary"
            size="sm"
            disabled={mutating}
            onClick={() => void handleDelete(row)}
          >
            Delete
          </AppButton>
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
            My listings
          </h1>
          <p className="mt-1 text-sm text-base-content/60">
            Drafts stay private until an admin approves them for buyers.
          </p>
        </div>
        <AppButton variant="primary" href="/agent/listings/new">
          <Icon name="plus-circle" size={15} />
          New listing
        </AppButton>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Filter listings by status"
          value={statusFilter}
          onChange={(event) => handleStatusChange(event.target.value)}
          className="select select-bordered select-sm rounded-lg"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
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
            placeholder="Search listings..."
            aria-label="Search listings"
            className="!pl-9"
          />
        </div>
      </div>

      {pageRows.length === 0 ? (
        <AppEmptyState
          icon={<Icon name="building" size={22} />}
          title="No listings yet"
          description="Create your first listing; it goes live once an admin approves it."
          action={
            <AppButton variant="primary" size="sm" href="/agent/listings/new">
              Create a listing
            </AppButton>
          }
        />
      ) : (
        <AppTable
          columns={columns}
          data={pageRows}
          rowKey="id"
          ariaLabel="Agent listings overview"
          emptyIcon={<Icon name="building" size={24} />}
          emptyMessage="No listings yet"
          emptyDescription="Create your first listing; it goes live once an admin approves it."
          pagination={{
            page,
            rowsPerPage,
            total: filtered.length,
            onPageChange: (next) => setPage(Math.max(0, next - 1)),
            onRowsPerPageChange: (next) => {
              setRowsPerPage(next);
              setPage(0);
            },
          }}
        />
      )}

      <p className="text-xs text-base-content/55">
        You can edit drafts and rejected listings. Listings that are live or
        waiting for review can&apos;t be changed.
      </p>
    </div>
  );
}
