'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BadgeCheck,
  Building2,
  Eye,
  MapPin,
  Search,
  UserCheck,
} from 'lucide-react';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { AppSelect } from '@/components/Blocks/Selector';
import { AppTable, type AppTableColumn } from '@/components/Blocks/AppTable';
import { formatMoney } from '@/lib/format';
import { useCompanyStore } from '../lib/company-store';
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

export function CompanyListingsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStatus = parseStatus(searchParams.get('status'));

  const { listings } = useCompanyStore();
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [agentFilter, setAgentFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedListing, setSelectedListing] = useState<CompanyListing | null>(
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
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'ALL') params.delete('status');
    else params.set('status', value);
    const qs = params.toString();
    router.replace(qs ? `/company/listings?${qs}` : '/company/listings', {
      scroll: false,
    });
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
              <MapPin size={11} className="shrink-0" />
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
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-base-content/85">
          <UserCheck size={14} className="text-primary" />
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
      title: '',
      className: 'text-right',
      render: (row) => (
        <AppButton
          variant="secondary"
          size="sm"
          className="h-8 min-h-0 gap-1 rounded-lg px-2.5 text-xs"
          onClick={(event) => {
            event.stopPropagation();
            setSelectedListing(row);
          }}
        >
          <Eye size={13} />
          Inspect
        </AppButton>
      ),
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
      <AppBox
        bordered
        radius="xl"
        padding={4}
        className="border-base-content/10 shadow-xs"
      >
        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_1fr_1.2fr_auto]">
          <AppSelect
            label="Status"
            size="sm"
            block
            value={statusFilter}
            onChange={(event) => handleStatusChange(event.target.value)}
            options={STATUS_OPTIONS}
          />

          <AppSelect
            label="Responsible agent"
            size="sm"
            block
            value={agentFilter}
            onChange={(event) => setAgentFilter(event.target.value)}
            options={agentOptions}
          />

          <div className="grid gap-1.5">
            <label
              htmlFor="company-listings-search"
              className="text-sm font-medium text-base-content"
            >
              Search
            </label>
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-base-content/45"
              />
              <AppInput
                id="company-listings-search"
                size="sm"
                block
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search property or area..."
                className="!pl-9"
              />
            </div>
          </div>

          <p className="pb-1.5 text-xs font-medium whitespace-nowrap text-base-content/60 md:text-right">
            Showing <strong className="text-base-content">{filtered.length}</strong>{' '}
            {filtered.length === 1 ? 'listing' : 'listings'}
          </p>
        </div>
      </AppBox>

      {/* Listings Table */}
      <AppTable
        columns={columns}
        data={filtered}
        rowKey="id"
        ariaLabel="Company listings overview"
        onRowClick={(row) => setSelectedListing(row)}
        emptyIcon={<Building2 size={24} />}
        emptyMessage="No listings match these filters"
        emptyDescription="Try clearing the status or agent filter to view all company listings."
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
                  <BadgeCheck size={15} className="text-primary" />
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
    </div>
  );
}
