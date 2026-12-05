'use client';

/**
 * PropertyCard — shared listing card used across the homepage featured grid,
 * /listings explore page, /saved, and anywhere else a property is surfaced.
 *
 * Design rules:
 *   • Flat 1px border (border-base-content/10 → hover:border-primary/40)
 *   • 4:3 photo aspect ratio, 1.03 image zoom on group-hover
 *   • No heavy drop shadows
 *   • All colours via semantic DaisyUI tokens (text-primary, bg-primary/10…)
 *   • Heart (save) top-right of photo, wired to saved-store.ts
 *   • "For Sale" / "For Rent" pill bottom-left of photo
 *   • "Verified" badge top-left of photo (when verified=true)
 *   • Title in text-base-content (ink), NOT text-primary
 *   • Price as the boldest text element in the card
 *   • Compare button toggles between "Compare" and "✓ Comparing"
 */

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import {
  Heart, BadgeCheck, MapPin, Bed, Bath, Maximize2, BarChart3,
} from 'lucide-react';
import { useIsSaved, toggleSavedProperty } from '@/lib/saved-store';
import {
  useIsCompared,
  useIsComparisonFull,
  toggleComparedProperty,
} from '@/lib/comparison-store';

export interface PropertyCardListing {
  id: string;
  title: string;
  /** e.g. "Bole, Addis Ababa" */
  neighborhood: string;
  /** Pre-formatted price string, e.g. "ETB 18,500,000" */
  price: string;
  /** Short suffix shown at reduced opacity, e.g. "for sale" or "/ mo" */
  priceLabel?: string;
  /** Pre-formatted price-per-m², e.g. "ETB 63,000 / m²" */
  pricePerSqm?: string;
  beds: number;
  baths: number;
  sqm: number;
  imageUrl?: string;
  type: 'buy' | 'rent';
  verified?: boolean;
  /** Match score 0–100 shown as a badge (optional, used on For You page). */
  matchScore?: number;
}

export interface PropertyCardProps {
  listing: PropertyCardListing;
  /**
   * When false (default), the compare button opens /compare?add=<id>.
   * When true, clicking toggles the comparison store directly.
   */
  interactiveCompare?: boolean;
  /**
   * Called when the compare button is clicked instead of the default action.
   * Useful when the parent needs to intercept (e.g. to show a toast).
   */
  onCompareToggle?: () => void;
}

export function PropertyCard({
  listing,
  interactiveCompare = false,
  onCompareToggle,
}: PropertyCardProps) {
  const saved        = useIsSaved(listing.id);
  const compared     = useIsCompared(listing.id);
  const compFull     = useIsComparisonFull();
  const [imgFailed, setImgFailed] = useState(false);

  const showImage = !!listing.imageUrl && !imgFailed;

  function handleSave(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    toggleSavedProperty(listing.id, `/listings/${listing.id}`, /* isLoggedIn */ true);
  }

  function handleCompare(e: React.MouseEvent) {
    e.preventDefault();
    if (onCompareToggle) {
      onCompareToggle();
      return;
    }
    if (interactiveCompare) {
      if (!compared && compFull) return; // caller should show toast
      toggleComparedProperty(listing.id);
    }
  }

  return (
    <article
      className={[
        'group flex flex-col overflow-hidden rounded-xl border bg-base-100',
        'transition-colors duration-200',
        compared
          ? 'border-primary'
          : 'border-base-content/10 hover:border-primary/40 hover:bg-base-200/40',
      ].join(' ')}
    >
      {/* ── Photo ── */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-base-200">
        {showImage ? (
          <Image
            src={listing.imageUrl!}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            unoptimized
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          /* Fallback — house icon centred in the placeholder */
          <div className="flex h-full w-full items-center justify-center">
            <svg aria-hidden width={64} height={64} viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"
              className="text-base-content/15">
              <path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" />
            </svg>
          </div>
        )}

        {/* Verified badge — top-left */}
        {listing.verified && (
          <span className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-md
            border border-primary/20 bg-primary/10 px-2 py-1
            text-[11px] font-semibold text-primary backdrop-blur-sm">
            <BadgeCheck size={12} strokeWidth={2.25} />
            Verified
          </span>
        )}

        {/* Match score — top-left (overrides verified when present) */}
        {listing.matchScore !== undefined && (
          <span className="absolute left-3 top-3 z-10 rounded-md border border-primary/20
            bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary backdrop-blur-sm">
            {listing.matchScore}% match
          </span>
        )}

        {/* Save heart — top-right */}
        <button
          type="button"
          aria-label={saved ? 'Remove from saved' : 'Save property'}
          aria-pressed={saved}
          onClick={handleSave}
          className="absolute right-3 top-3 z-10 grid size-8 place-items-center
            rounded-full border border-white/20 bg-black/30 backdrop-blur-sm
            transition-colors hover:bg-black/50"
        >
          <Heart
            size={15}
            strokeWidth={2}
            className={saved ? 'fill-error stroke-error' : 'stroke-white'}
          />
        </button>

        {/* For Sale / For Rent pill — bottom-left */}
        <span className="absolute bottom-3 left-3 z-10 rounded-md border border-white/20
          bg-black/40 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          {listing.type === 'rent' ? 'For Rent' : 'For Sale'}
        </span>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-3 p-5">

        {/* Neighbourhood */}
        <div className="flex items-center gap-1.5 text-xs text-base-content/50">
          <MapPin size={12} strokeWidth={2} />
          <span className="truncate">{listing.neighborhood}</span>
        </div>

        {/* Title — ink (text-base-content), NOT text-primary */}
        <h3 className="text-[15px] font-semibold leading-snug text-base-content
          transition-colors duration-200 group-hover:text-primary line-clamp-2">
          {listing.title}
        </h3>

        {/* Price — boldest element in the card */}
        <p className="text-lg font-extrabold tracking-tight text-base-content">
          {listing.price}
          {listing.priceLabel && (
            <span className="ml-1 text-sm font-normal text-base-content/50">
              {listing.priceLabel}
            </span>
          )}
        </p>

        {listing.pricePerSqm && (
          <p className="-mt-2 text-xs text-base-content/55">{listing.pricePerSqm}</p>
        )}

        {/* Specs strip */}
        <div className="flex items-center gap-4 border-t border-base-content/10 pt-3 text-xs text-base-content/60">
          <span className="flex items-center gap-1.5">
            <Bed size={13} strokeWidth={1.75} />
            {listing.beds} Beds
          </span>
          <span className="flex items-center gap-1.5">
            <Bath size={13} strokeWidth={1.75} />
            {listing.baths} Baths
          </span>
          <span className="flex items-center gap-1.5">
            <Maximize2 size={12} strokeWidth={1.75} />
            {listing.sqm} m²
          </span>
        </div>

        {/* Actions */}
        <div className="mt-auto flex items-center gap-2 pt-1">
          {/* Compare — toggle or link depending on interactiveCompare */}
          {interactiveCompare || onCompareToggle ? (
            <button
              type="button"
              aria-pressed={compared}
              disabled={!compared && compFull && !onCompareToggle}
              onClick={handleCompare}
              className={[
                'btn h-9 min-h-0 flex-1 gap-1.5 rounded-lg border text-[13px] font-medium shadow-none transition-colors',
                compared
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-base-content/15 bg-transparent text-base-content/70 hover:border-primary/40 hover:bg-primary/5 hover:text-primary disabled:opacity-40',
              ].join(' ')}
            >
              <BarChart3 size={14} strokeWidth={1.75} />
              {compared ? '✓ Comparing' : 'Compare'}
            </button>
          ) : (
            <Link
              href={`/compare?add=${listing.id}`}
              className="btn h-9 min-h-0 flex-1 gap-1.5 rounded-lg border border-base-content/15
                bg-transparent text-[13px] font-medium text-base-content/70 shadow-none no-underline
                transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
            >
              <BarChart3 size={14} strokeWidth={1.75} />
              Compare
            </Link>
          )}

          {/* View Details */}
          <Link
            href={`/listings/${listing.id}`}
            className="btn btn-primary h-9 min-h-0 flex-1 rounded-lg text-[13px] font-semibold
              no-underline shadow-none"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
