'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  X, Share2, Trash2, GitCompareArrows,
  Bed, Bath, Maximize2, MapPin, Building2,
} from 'lucide-react';
import { useApiClient } from '@/providers/AuthProvider';
import {
  getComparedPropertyIds,
  setComparedPropertyIds,
  useComparisonCount,
} from '@/lib/comparison-store';
import { demoListings } from '@/features/listings/api/demo-listings';
import { toCardData } from '@/features/listings/api/mappers';
import type { BackendListing } from '@/types/backend';
import { formatETB, formatPricePerSqm } from '@/features/listings/utils/format';
import { bestValueIndex } from '../utils/best-value';
import { useToast } from '@/components/Blocks/ToastNotification';
import type { ListingCardData } from '@/features/listings/types/listing';

const MAX_SLOTS = 4;

interface CompareRow {
  label: string;
  key: keyof ListingCardData | 'pricePerSqm';
  direction?: 'low' | 'high';
  format: (l: ListingCardData) => string | number;
}

const ROWS: CompareRow[] = [
  { label: 'Price',          key: 'price',         direction: 'low',  format: (l) => formatETB(l.price) },
  { label: 'Price / m²',     key: 'pricePerSqm',   direction: 'low',  format: (l) => formatPricePerSqm(l.price, l.squareMeters) },
  { label: 'Bedrooms',       key: 'bedrooms',      direction: 'high', format: (l) => l.bedrooms === 0 ? 'Studio' : l.bedrooms },
  { label: 'Bathrooms',      key: 'bathrooms',     direction: 'high', format: (l) => l.bathrooms },
  { label: 'Area (m²)',      key: 'squareMeters',  direction: 'high', format: (l) => `${l.squareMeters} m²` },
  { label: 'Property type',  key: 'propertyType',  format: (l) => l.propertyType },
  { label: 'Neighbourhood',  key: 'address',       format: (l) => `${l.address}, ${l.city}` },
  { label: 'Company',        key: 'companyName',   format: (l) => l.companyName },
  { label: 'Payment terms',  key: 'paymentTerms',  format: (l) => l.paymentTerms ?? '—' },
];

function rawValue(l: ListingCardData, key: CompareRow['key']): number | null {
  if (key === 'pricePerSqm') return l.price / l.squareMeters;
  const v = l[key as keyof ListingCardData];
  return typeof v === 'number' ? v : null;
}

export function CompareClient() {
  const count = useComparisonCount();
  const [onlyDiffs, setOnlyDiffs] = useState(false);
  const { showToast } = useToast();
  const api = useApiClient();

  const ids      = getComparedPropertyIds();
  const [listings, setListings] = useState<ListingCardData[]>([]);

  // POST /comparison returns the selected listings; with fewer than two
  // picks or during a backend outage the bundled demo rows keep the table
  // usable.
  const idsKey = ids.join(',');
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (ids.length < 2) {
        setListings(
          ids
            .map((id) => demoListings.find((l) => l.id === id))
            .filter((l): l is ListingCardData => !!l),
        );
        return;
      }
      const response = await api.post<{ listings: BackendListing[] }>(
        'comparison',
        { listingIds: ids },
      );
      if (cancelled) return;
      if (response.success && Array.isArray(response.data?.listings)) {
        setListings(response.data.listings.map(toCardData));
      } else {
        setListings(
          ids
            .map((id) => demoListings.find((l) => l.id === id))
            .filter((l): l is ListingCardData => !!l),
        );
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
    // ids is rebuilt on every render; the joined key covers its contents.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, idsKey]);

  function removeColumn(id: string) {
    setComparedPropertyIds(ids.filter((i) => i !== id));
  }

  function clearAll() {
    setComparedPropertyIds([]);
  }

  function handleShare() {
    const url = `${window.location.origin}/compare?ids=${ids.join(',')}`;
    navigator.clipboard
      .writeText(url)
      .then(() => showToast('Compare link copied!', 'success'))
      .catch(() => showToast('Could not copy link.', 'error'));
  }

  // Filter rows where all values are the same (for "only differences" mode).
  const visibleRows = onlyDiffs
    ? ROWS.filter((row) => {
        if (!row.direction) return true; // non-numeric rows always shown in diff mode
        const vals = listings.map((l) => rawValue(l, row.key));
        const nums = vals.filter((v): v is number => v !== null);
        return nums.length > 1 && new Set(nums).size > 1;
      })
    : ROWS;

  // ── Empty state ──
  if (count === 0) {
    return (
      <div className="mx-auto flex w-[calc(100%-32px)] max-w-[1500px] flex-col items-center gap-6 py-20 text-center max-[520px]:w-[calc(100%-20px)]">
        <GitCompareArrows size={48} className="text-base-content/20" />
        <div>
          <h1 className="text-[22px] font-extrabold text-base-content">Nothing to compare yet</h1>
          <p className="mt-2 text-sm text-base-content/55">
            Add up to 4 homes from the listings or your saved homes.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/listings" className="btn btn-primary btn-sm rounded-xl text-sm font-semibold">
            Browse properties
          </Link>
          <Link href="/saved" className="btn btn-sm rounded-xl border border-base-content/15 text-sm">
            View saved homes
          </Link>
        </div>
      </div>
    );
  }

  // ── Compare table ──
  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8 max-[520px]:w-[calc(100%-20px)]">

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[clamp(20px,3vw,28px)] font-extrabold tracking-tight text-base-content">
            Compare homes
          </h1>
          <p className="mt-1 text-sm text-base-content/50">
            {count} of {MAX_SLOTS} slots used
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={onlyDiffs}
              onChange={(e) => setOnlyDiffs(e.target.checked)}
              className="checkbox checkbox-primary checkbox-sm"
            />
            Only differences
          </label>
          <button
            type="button"
            onClick={handleShare}
            className="btn btn-ghost btn-sm gap-1.5 rounded-lg border border-base-content/15"
          >
            <Share2 size={13} /> Share
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="btn btn-ghost btn-sm gap-1.5 rounded-lg border border-base-content/15 text-error/70 hover:border-error/30 hover:bg-error/5 hover:text-error"
          >
            <Trash2 size={13} /> Clear all
          </button>
        </div>
      </div>

      {/* Responsive scroll wrapper */}
      <div className="overflow-x-auto rounded-2xl border border-base-content/10">
        <table className="w-full min-w-[560px] border-collapse">
          {/* ── Column headers ── */}
          <thead>
            <tr>
              {/* Row label column */}
              <th className="w-36 border-b border-base-content/10 bg-base-200/60 p-4 text-left text-[11px] font-semibold uppercase tracking-widest text-base-content/40" />

              {/* Property columns */}
              {listings.map((l) => (
                <th
                  key={l.id}
                  className="border-b border-l border-base-content/10 bg-base-200/60 p-4 text-left"
                >
                  <div className="relative flex flex-col gap-2">
                    {/* Remove button */}
                    <button
                      type="button"
                      onClick={() => removeColumn(l.id)}
                      aria-label={`Remove ${l.title} from compare`}
                      className="absolute right-0 top-0 rounded-full p-0.5 text-base-content/30 hover:bg-base-300 hover:text-base-content"
                    >
                      <X size={14} />
                    </button>

                    {/* Thumbnail */}
                    {l.images[0] && (
                      <div className="relative h-24 w-full overflow-hidden rounded-lg">
                        <Image
                          src={l.images[0]}
                          alt={l.title}
                          fill
                          className="object-cover"
                          unoptimized
                          loading="lazy"
                        />
                      </div>
                    )}

                    <div>
                      <p className="pr-5 text-[13px] font-semibold leading-snug text-base-content">
                        {l.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-base-content/50">
                        <MapPin size={10} />{l.address}
                      </p>
                    </div>

                    <Link
                      href={`/listings/${l.id}`}
                      className="text-[12px] font-semibold text-primary hover:underline"
                    >
                      View details →
                    </Link>
                  </div>
                </th>
              ))}

              {/* Empty slots */}
              {Array.from({ length: MAX_SLOTS - listings.length }).map((_, i) => (
                <th
                  key={`empty-${i}`}
                  className="border-b border-l border-base-content/10 bg-base-200/30 p-4 align-top"
                >
                  <div className="flex flex-col items-center gap-3 py-4 text-center">
                    <div className="grid size-10 place-items-center rounded-full border border-dashed border-base-content/15 text-base-content/20">
                      +
                    </div>
                    <div className="flex flex-col gap-1">
                      <Link href="/listings" className="text-[12px] font-semibold text-primary hover:underline">
                        Browse listings
                      </Link>
                      <Link href="/saved" className="text-[12px] text-base-content/40 hover:text-primary">
                        or saved homes
                      </Link>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          {/* ── Data rows ── */}
          <tbody>
            {visibleRows.map((row) => {
              const numericValues = listings.map((l) => rawValue(l, row.key));
              const bestIdx = row.direction
                ? bestValueIndex(numericValues, row.direction)
                : -1;

              return (
                <tr key={row.label} className="border-b border-base-content/8 last:border-0">
                  {/* Row label */}
                  <td className="bg-base-200/40 p-4 text-[12px] font-semibold uppercase tracking-wide text-base-content/50">
                    {row.label}
                  </td>

                  {/* Value cells */}
                  {listings.map((l, colIdx) => {
                    const isBest = bestIdx === colIdx;
                    return (
                      <td
                        key={l.id}
                        className={`border-l border-base-content/10 p-4 text-sm ${
                          isBest
                            ? 'bg-success/8 text-success'
                            : 'text-base-content'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {isBest && (
                            <span className="inline-flex items-center gap-0.5 rounded-md border border-success/30 bg-success/10 px-1.5 py-0.5 text-[10px] font-bold text-success">
                              Best
                            </span>
                          )}
                          <span className={isBest ? 'font-semibold' : ''}>
                            {String(row.format(l))}
                          </span>
                        </div>
                      </td>
                    );
                  })}

                  {/* Empty slot cells */}
                  {Array.from({ length: MAX_SLOTS - listings.length }).map((_, i) => (
                    <td key={`empty-${i}`} className="border-l border-base-content/10 bg-base-200/20 p-4" />
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
