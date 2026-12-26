'use client';

// Listing moderation queue: pending-review listings first, with approve and
// reject (reason required) actions against PATCH /admin/listings/:id/review.
import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { AppTable, type AppTableColumn } from '@/components/Blocks/AppTable';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import { formatMoney } from '@/lib/format';
import { reviewListing } from '../api/actions';
import type { AdminListingRow } from '../api/admin';

type Tab = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
const TABS: { id: Tab; label: string }[] = [
  { id: 'PENDING_REVIEW', label: 'Pending review' },
  { id: 'APPROVED', label: 'Live' },
  { id: 'REJECTED', label: 'Rejected' },
];

function parseTab(raw: string | null): Tab {
  return raw === 'APPROVED' || raw === 'REJECTED' ? raw : 'PENDING_REVIEW';
}

const STATE_LABEL: Record<AdminListingRow['state'], string> = {
  DRAFT: 'Draft',
  PENDING_REVIEW: 'Pending review',
  APPROVED: 'Live',
  REJECTED: 'Rejected',
};

export function AdminListingsView({ listings }: { listings: AdminListingRow[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<Tab>(parseTab(searchParams.get('tab')));
  const [rejectTarget, setRejectTarget] = useState<AdminListingRow | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [deciding, setDeciding] = useState(false);
  const [details, setDetails] = useState<AdminListingRow | null>(null);

  const counts = useMemo(
    () => ({
      PENDING_REVIEW: listings.filter((l) => l.state === 'PENDING_REVIEW').length,
      APPROVED: listings.filter((l) => l.state === 'APPROVED').length,
      REJECTED: listings.filter((l) => l.state === 'REJECTED').length,
    }),
    [listings],
  );

  const visible = useMemo(
    () => listings.filter((listing) => listing.state === activeTab),
    [listings, activeTab],
  );

  function handleTabChange(next: Tab) {
    setActiveTab(next);
    router.replace(`/admin/listings?tab=${next}`, { scroll: false });
  }

  async function approve(listing: AdminListingRow) {
    if (deciding) return;
    setDeciding(true);
    const result = await reviewListing({ listingId: listing.id, state: 'APPROVED' });
    setDeciding(false);
    if (result.ok) {
      showToast(`"${listing.title}" is now live for buyers.`, 'success');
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
    const result = await reviewListing({
      listingId: rejectTarget.id,
      state: 'REJECTED',
      rejectionReason: trimmed,
    });
    setDeciding(false);
    if (result.ok) {
      showToast(`"${rejectTarget.title}" rejected.`, 'info');
      setRejectTarget(null);
      setRejectReason('');
      setReasonError(undefined);
      router.refresh();
    } else {
      showToast(result.message, 'error');
    }
  }

  const columns: AppTableColumn<AdminListingRow>[] = [
    {
      key: 'title',
      title: 'Listing',
      render: (row) => (
        <div className="min-w-[220px]">
          <p className="truncate font-semibold text-base-content">{row.title}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-base-content/60">
            <Icon name="map-pin" size={11} className="shrink-0" />
            {row.area}, {row.city}
          </p>
          {row.state === 'REJECTED' && row.rejectionReason ? (
            <p className="mt-1 line-clamp-2 text-xs text-error">{row.rejectionReason}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'companyName',
      title: 'Company · Agent',
      render: (row) => (
        <div className="min-w-[160px] text-sm text-base-content/85">
          <p className="truncate">{row.companyName}</p>
          <p className="truncate text-xs text-base-content/60">{row.agentName}</p>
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
      key: 'actions',
      title: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <AppButton
            variant="secondary"
            size="sm"
            aria-label={`View details of ${row.title}`}
            onClick={() => setDetails(row)}
          >
            View
          </AppButton>
          {row.state === 'PENDING_REVIEW' ? (
            <>
              <AppButton
                variant="primary"
                size="sm"
                disabled={deciding}
                onClick={() => void approve(row)}
              >
                Approve
              </AppButton>
              <AppButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setRejectTarget(row);
                  setRejectReason('');
                  setReasonError(undefined);
                }}
              >
                Reject
              </AppButton>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
          Listing moderation
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Approved listings become visible to buyers immediately.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Listing moderation groups"
        className="inline-flex w-fit rounded-xl border border-base-content/10 bg-base-100 p-1 shadow-xs"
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

      {visible.length === 0 ? (
        <AppBox bordered radius="xl" padding={0} className="border-dashed border-base-content/15">
          <AppEmptyState
            icon={<Icon name="building" size={22} />}
            title={`No ${STATE_LABEL[activeTab].toLowerCase()} listings`}
            description="Agent and company submissions awaiting review appear here."
          />
        </AppBox>
      ) : (
        <AppTable
          columns={columns}
          data={visible}
          rowKey="id"
          ariaLabel="Admin listing moderation"
          emptyIcon={<Icon name="building" size={24} />}
          emptyMessage="No listings in this state"
          emptyDescription="Submissions awaiting review appear here."
        />
      )}

      <AppModal
        open={details !== null}
        onClose={() => setDetails(null)}
        title={details?.title ?? ''}
        size="lg"
      >
        {details && <ListingDetails listing={details} />}
      </AppModal>

      <AppModal
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        title={`Reject "${rejectTarget?.title ?? ''}"`}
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
              Reject listing
            </AppButton>
          </div>
        </div>
      </AppModal>
    </div>
  );
}

function ListingDetails({ listing }: { listing: AdminListingRow }) {
  const facts = [
    ['Company', listing.companyName],
    ['Agent', listing.agentName],
    ['Location', `${listing.area}, ${listing.city}`],
    ['Property type', listing.propertyType],
    ['Bedrooms', listing.bedrooms],
    ['Bathrooms', listing.bathrooms],
    ['Finishing level', listing.finishingLevel],
    ['Total price', formatMoney(listing.totalPrice, listing.currency)],
    ['Size', `${listing.sizeM2} m²`],
    [
      'Price per m²',
      `${listing.currency} ${listing.pricePerM2.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
    ],
    ['Payment terms', listing.paymentTerms],
  ];
  return (
    <div className="grid gap-4 text-sm">
      {listing.images.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {listing.images.map((src, index) => (
            <a
              key={src}
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="relative aspect-[4/3] overflow-hidden rounded-lg bg-base-200"
            >
              <Image
                src={src}
                alt={`Photo ${index + 1} of ${listing.title}`}
                fill
                unoptimized
                className="object-cover"
              />
            </a>
          ))}
        </div>
      ) : (
        <p className="text-base-content/60">This listing has no photos.</p>
      )}
      <p className="whitespace-pre-line text-base-content/80">
        {listing.description}
      </p>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="shrink-0 text-base-content/60">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
