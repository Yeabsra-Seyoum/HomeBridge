'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Heart, Undo2 } from 'lucide-react';
import { useToast } from '@/components/Blocks/ToastNotification';
import { setSaved } from '@/lib/saved-store';
import {
  toggleComparedProperty,
  useIsCompared,
  useIsComparisonFull,
} from '@/lib/comparison-store';
import type { ListingCardData } from '../types/listing';
import { formatETB, formatPricePerSqm } from '../utils/format';
import {
  Bed, Bath, Maximize2, MapPin, BarChart3,
} from 'lucide-react';

function SavedCard({
  listing,
  onRemove,
}: {
  listing: ListingCardData;
  onRemove: () => void;
}) {
  const compared       = useIsCompared(listing.id);
  const comparisonFull = useIsComparisonFull();
  const { showToast } = useToast();

  function handleCompare() {
    if (!compared && comparisonFull) {
      showToast('You can compare up to 4 homes at a time.', 'warning');
      return;
    }
    toggleComparedProperty(listing.id);
  }

  return (
    <div className="group flex flex-col gap-4 rounded-xl border border-base-content/10 bg-base-100 p-5 transition-colors duration-200 hover:border-primary/30 sm:flex-row sm:gap-5">
      {/* Thumbnail */}
      {listing.images[0] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={listing.images[0]}
          alt={listing.title}
          className="h-36 w-full rounded-lg object-cover sm:h-28 sm:w-44 sm:shrink-0"
          loading="lazy"
        />
      )}

      {/* Detail */}
      <div className="flex flex-1 flex-col gap-2 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs text-base-content/50">
              <MapPin size={11} />
              {listing.address}, {listing.city}
            </p>
            <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-base-content">
              {listing.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove from saved"
            className="shrink-0 text-base-content/30 transition-colors hover:text-error"
          >
            <Heart size={18} fill="currentColor" className="text-error/70" />
          </button>
        </div>

        <p className="text-[17px] font-bold text-base-content">
          {formatETB(listing.price)}
          <span className="ml-1 text-sm font-normal text-base-content/50">
            · {formatPricePerSqm(listing.pricePerSqm)}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-3 text-xs text-base-content/55">
          <span className="flex items-center gap-1"><Bed size={12} />{listing.bedrooms} beds</span>
          <span className="flex items-center gap-1"><Bath size={12} />{listing.bathrooms} baths</span>
          <span className="flex items-center gap-1"><Maximize2 size={11} />{listing.squareMeters} m²</span>
        </div>

        {/* Actions */}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Link
            href={`/listings/${listing.id}`}
            className="btn btn-primary btn-sm rounded-lg text-xs font-semibold"
          >
            View Details
          </Link>
          <button
            type="button"
            onClick={handleCompare}
            aria-pressed={compared}
            className={`btn btn-sm rounded-lg border text-xs font-medium transition-colors ${
              compared
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-base-content/15 hover:border-primary/40 hover:text-primary'
            }`}
          >
            <BarChart3 size={12} />
            {compared ? '✓ Comparing' : 'Compare'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SavedClient({ listings }: { listings: ListingCardData[] }) {
  const { showToast } = useToast();
  // Removed homes stay in `listings`, so an undo puts them back in place.
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [undoId, setUndoId] = useState<string | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const displayed = listings.filter((l) => !removedIds.includes(l.id));

  const hide = (id: string) => setRemovedIds((prev) => [...prev, id]);
  const show = (id: string) =>
    setRemovedIds((prev) => prev.filter((item) => item !== id));

  async function handleRemove(id: string) {
    hide(id);
    const result = await setSaved(id, false);
    if (!result.ok) {
      show(id);
      showToast(result.message, 'error');
      return;
    }
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndoId(id);
    undoTimer.current = setTimeout(() => setUndoId(null), 5000);
  }

  async function handleUndo() {
    if (!undoId) return;
    const id = undoId;
    setUndoId(null);
    const result = await setSaved(id, true);
    if (result.ok) show(id);
    else showToast(result.message, 'error');
  }

  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);

  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8 max-[520px]:w-[calc(100%-20px)]">

      <h1 className="mb-1 text-[clamp(22px,3vw,30px)] font-extrabold tracking-tight text-base-content">
        Saved homes
      </h1>
      <p className="mb-6 text-sm text-base-content/50">{displayed.length} saved propert{displayed.length !== 1 ? 'ies' : 'y'}</p>

      {/* Undo banner */}
      {undoId && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-base-content/10 bg-base-200 px-4 py-3 text-sm">
          Property removed.
          <button
            type="button"
            onClick={handleUndo}
            className="ml-auto flex items-center gap-1.5 font-semibold text-primary hover:underline"
          >
            <Undo2 size={14} /> Undo
          </button>
        </div>
      )}

      {/* List */}
      {displayed.length === 0 ? (
        <div className="flex flex-col items-center gap-5 rounded-2xl border border-dashed border-base-content/15 py-16 text-center">
          <Heart size={36} className="text-base-content/20" />
          <div>
            <p className="font-semibold text-base-content">No saved homes yet</p>
            <p className="mt-1 text-sm text-base-content/50">
              Tap the heart icon on any listing to save it here.
            </p>
          </div>
          <Link href="/listings" className="btn btn-primary btn-sm rounded-xl text-sm font-semibold">
            Browse properties
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {displayed.map((listing) => (
            <SavedCard
              key={listing.id}
              listing={listing}
              onRemove={() => handleRemove(listing.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
