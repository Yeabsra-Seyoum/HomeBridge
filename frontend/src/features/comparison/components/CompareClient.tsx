'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  X, Share2, Trash2, GitCompareArrows,
  Bed, Bath, Maximize2, MapPin, Building2,
} from 'lucide-react';
import { publicFetch } from '@/lib/public-api';
import {
  MAX_COMPARISONS,
  setComparedPropertyIds,
  useComparedPropertyIds,
} from '@/lib/comparison-store';
import { getListingCard, isMissing } from '@/features/listings/api/listing';
import { toCardData } from '@/features/listings/api/mappers';
import type { BackendListing } from '@/types/backend';
import { formatETB, formatPricePerSqm } from '@/features/listings/utils/format';
import { bestValueIndex } from '../utils/best-value';
import { useToast } from '@/components/Blocks/ToastNotification';
import type { ListingCardData } from '@/features/listings/types/listing';

interface CompareRow {
  label: string;
  key: keyof ListingCardData;
  direction?: 'low' | 'high';
  format: (l: ListingCardData) => string | number;
}

// The price rows keep the order used on cards and detail pages (FR-021).
const ROWS: CompareRow[] = [
  { label: 'Price',          key: 'price',          direction: 'low',  format: (l) => formatETB(l.price) },
  { label: 'Size',           key: 'squareMeters',   direction: 'high', format: (l) => `${l.squareMeters} m²` },
  { label: 'Price / m²',     key: 'pricePerSqm',    direction: 'low',  format: (l) => formatPricePerSqm(l.pricePerSqm) },
  { label: 'Payment terms',  key: 'paymentTerms',   format: (l) => l.paymentTerms ?? '—' },
  { label: 'Location',       key: 'address',        format: (l) => `${l.address}, ${l.city}` },
  { label: 'Property type',  key: 'propertyType',   format: (l) => l.propertyType },
  { label: 'Bedrooms',       key: 'bedrooms',       direction: 'high', format: (l) => l.bedrooms === 0 ? 'Studio' : l.bedrooms },
  { label: 'Bathrooms',      key: 'bathrooms',      direction: 'high', format: (l) => l.bathrooms },
  { label: 'Finishing level', key: 'finishingLevel', format: (l) => l.finishingLevel },
  { label: 'Company',        key: 'companyName',    format: (l) => l.companyName },
];

type Loaded =
  | { ok: true; listings: ListingCardData[]; missing: string[] }
  | { ok: false; message: string };

async function loadOneByOne(ids: string[]): Promise<Loaded> {
  const results = await Promise.all(ids.map((id) => getListingCard(id)));
  const listings: ListingCardData[] = [];
  const missing: string[] = [];
  for (const [index, result] of results.entries()) {
    if (result.ok) listings.push(result.data);
    else if (isMissing(result)) missing.push(ids[index]);
    else return { ok: false, message: result.message };
  }
  return { ok: true, listings, missing };
}

async function loadComparison(ids: string[]): Promise<Loaded> {
  // POST /comparison needs at least two listings, and refuses the whole set
  // when one is no longer published. Then find out which one it was.
  if (ids.length < 2) return loadOneByOne(ids);
  const result = await publicFetch<{ listings: BackendListing[] }>(
    'comparison',
    { method: 'POST', body: { listingIds: ids } },
  );
  if (result.ok) {
    return {
      ok: true,
      listings: result.data.listings.map(toCardData),
      missing: [],
    };
  }
  return isMissing(result)
    ? loadOneByOne(ids)
    : { ok: false, message: result.message };
}

function rawValue(l: ListingCardData, key: CompareRow['key']): number | null {
  const v = l[key];
  return typeof v === 'number' ? v : null;
}

/** `sharedIds` come from a /compare?ids= link; otherwise the own list is shown. */
export function CompareClient({ sharedIds }: { sharedIds: string[] }) {
  const router = useRouter();
  const ownIds = useComparedPropertyIds();
  const shared = sharedIds.length > 0;
  const ids = shared ? sharedIds : ownIds;
  const [onlyDiffs, setOnlyDiffs] = useState(false);
  const { showToast } = useToast();

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);
  const idsKey = ids.join(',');
  useEffect(() => {
    if (!idsKey) return;
    let cancelled = false;
    void loadComparison(idsKey.split(',')).then((result) => {
      if (cancelled) return;
      setLoaded(result);
      if (result.ok && result.missing.length > 0) {
        showToast('A home that is no longer available was left out.', 'info');
        if (!shared) {
          setComparedPropertyIds(
            idsKey.split(',').filter((id) => !result.missing.includes(id)),
          );
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [idsKey, attempt, shared, showToast]);

  // Removing a column shows at once, without waiting for the reload.
  const listings = loaded?.ok
    ? loaded.listings.filter((l) => ids.includes(l.id))
    : [];

  function removeColumn(id: string) {
    setComparedPropertyIds(ownIds.filter((i) => i !== id));
  }

  function clearAll() {
    setComparedPropertyIds([]);
  }

  function keepShared() {
    setComparedPropertyIds(listings.map((l) => l.id));
    router.replace('/compare');
  }

  function handleShare() {
    const url = `${window.location.origin}/compare?ids=${ids.join(',')}`;
    navigator.clipboard
      .writeText(url)
      .then(() => showToast('Compare link copied!', 'success'))
      .catch(() => showToast('Could not copy link.', 'error'));
  }

  const visibleRows = onlyDiffs
    ? ROWS.filter((row) => new Set(listings.map(row.format)).size > 1)
    : ROWS;

  // ── Empty state ──
  if (ids.length === 0) {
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

  if (loaded && !loaded.ok) {
    return (
      <div role="alert" className="mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-20 text-center">
        <h1 className="text-[22px] font-extrabold">We couldn&apos;t load this comparison</h1>
        <p className="text-sm text-base-content/70">{loaded.message}</p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="btn btn-primary btn-sm rounded-xl"
        >
          Try again
        </button>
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
            {shared
              ? 'Someone shared this comparison with you.'
              : `${ids.length} of ${MAX_COMPARISONS} slots used`}
            {!shared && ids.length === 1 && ' · Add at least one more home to compare.'}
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
          {shared ? (
            <>
              <button
                type="button"
                onClick={keepShared}
                disabled={listings.length === 0}
                className="btn btn-primary btn-sm rounded-lg"
              >
                {ownIds.length > 0 ? 'Replace my comparison with this' : 'Keep this comparison'}
              </button>
              {ownIds.length > 0 && (
                <Link href="/compare" className="btn btn-ghost btn-sm rounded-lg border border-base-content/15">
                  Open mine
                </Link>
              )}
            </>
          ) : (
          <button
            type="button"
            onClick={clearAll}
            className="btn btn-ghost btn-sm gap-1.5 rounded-lg border border-base-content/15 text-error/70 hover:border-error/30 hover:bg-error/5 hover:text-error"
          >
            <Trash2 size={13} /> Clear all
          </button>
          )}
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
                    {!shared && (
                    <button
                      type="button"
                      onClick={() => removeColumn(l.id)}
                      aria-label={`Remove ${l.title} from compare`}
                      className="absolute right-0 top-0 rounded-full p-0.5 text-base-content/30 hover:bg-base-300 hover:text-base-content"
                    >
                      <X size={14} />
                    </button>
                    )}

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
              {Array.from({ length: MAX_COMPARISONS - listings.length }).map((_, i) => (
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
                  {Array.from({ length: MAX_COMPARISONS - listings.length }).map((_, i) => (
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
