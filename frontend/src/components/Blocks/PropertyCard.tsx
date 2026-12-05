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
 *
 * Props compatibility:
 *   This component supports two compare APIs so it works with both the
 *   feature/home-page callers (interactiveCompare / onCompareToggle) and
 *   develop's ListingCard caller (compare: { added, disabled, onToggle }).
 */

import Image from 'next/image';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import {
  Heart, BadgeCheck, MapPin, Bed, Bath, Maximize2, BarChart3, Building2,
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
  /** Developer / company name shown below the specs strip. */
  companyName?: string;
  /** Payment terms string, e.g. "30% down, 24 months". */
  paymentTerms?: string;
}

/**
 * Explicit compare-toggle prop passed by develop's ListingCard.
 * When provided it takes precedence over interactiveCompare.
 */
export interface PropertyCardCompare {
  added: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

export interface PropertyCardProps {
  listing: PropertyCardListing;
  /**
   * develop's ListingCard API: explicit compare state object.
   * When present, compare button uses these values directly.
   */
  compare?: PropertyCardCompare;
  /**
   * Replaces the "For Sale / For Rent" tag. Used by develop's ListingCard
   * to inject a match-score badge.
   */
  badge?: ReactNode;
  /** Called when the photo fails to load. */
  onImageError?: () => void;
  /** Slot rendered above the action buttons (match reasons, etc.). */
  children?: ReactNode;
  /**
   * feature/home-page API: when true, clicking compare toggles the store
   * directly instead of linking to /compare?add=<id>.
   * Ignored when `compare` prop is provided.
   */
  interactiveCompare?: boolean;
  /**
   * feature/home-page API: intercept compare toggle (e.g. to show a toast).
   * Ignored when `compare` prop is provided.
   */
  onCompareToggle?: () => void;
}

export function PropertyCard({
  listing,
  compare,
  badge,
  onImageError,
  children,
  interactiveCompare = false,
  onCompareToggle,
}: PropertyCardProps) {
  // Store hooks used when no explicit `compare` prop is provided.
  const storeCompared  = useIsCompared(listing.id);
  const storeCompFull  = useIsComparisonFull();

  // Resolve which compare values to actually use.
  const compared  = compare ? compare.added    : storeCompared;
  const compFull  = compare ? !!compare.disabled : storeCompFull;

  const saved         = useIsSaved(listing.id);
  const [imgFailed, setImgFailed] = useState(false);

  const showImage = !!listing.imageUrl && !imgFailed;

  function handleImageError() {
    setImgFailed(true);
    onImageError?.();
  }

  function handleSave(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    toggleSavedProperty(listing.id, `/listings/${listing.id}`, /* isLoggedIn */ true);
  }

  function handleCompareClick(e: React.MouseEvent) {
    e.preventDefault();
    if (compare) {
      compare.onToggle();
      return;
    }
    if (onCompareToggle) {
      onCompareToggle();
      return;
    }
    if (interactiveCompare) {
      if (!storeCompared && storeCompFull) return;
      toggleComparedProperty(listing.id);
    }
  }

  const useToggleCompare = !!(compare || interactiveCompare || onCompareToggle);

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
            onError={handleImageError}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <svg aria-hidden width={64} height={64} viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"
              className="text-base-content/15">
              <path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" />
            </svg>
          </div>
        )}

        {/* Verified badge — top-left (overridden by badge prop or matchScore) */}
        {!badge && listing.verified && !listing.matchScore && (
          <span className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-md
            border border-primary/20 bg-primary/10 px-2 py-1
            text-[11px] font-semibold text-primary backdrop-blur-sm">
            <BadgeCheck size={12} strokeWidth={2.25} />
            Verified
          </span>
        )}

        {/* Match score — top-left */}
        {!badge && listing.matchScore !== undefined && (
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

        {/* badge prop (match score from ListingCard) — top-right, replaces type tag */}
        {badge}

        {/* For Sale / For Rent pill — bottom-left */}
        {!badge && (
          <span className="absolute bottom-3 left-3 z-10 rounded-md border border-white/20
            bg-black/40 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            {listing.type === 'rent' ? 'For Rent' : 'For Sale'}
          </span>
        )}
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-3 p-5">

        <div className="flex items-center gap-1.5 text-xs text-base-content/50">
          <MapPin size={12} strokeWidth={2} />
          <span className="truncate">{listing.neighborhood}</span>
        </div>

        {/* Title — ink, NOT text-primary */}
        <h3 className="text-[15px] font-semibold leading-snug text-base-content
          transition-colors duration-200 group-hover:text-primary line-clamp-2">
          {listing.title}
        </h3>

        {/* Price — boldest element */}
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

        {/* Company / payment terms (from develop's ListingCardData) */}
        {(listing.companyName || listing.paymentTerms) && (
          <div className="flex flex-col gap-1 text-xs text-base-content/70">
            {listing.companyName && (
              <span className="flex items-center gap-1.5">
                <Building2 size={13} strokeWidth={1.75} />
                {listing.companyName}
              </span>
            )}
            {listing.paymentTerms && <span>{listing.paymentTerms}</span>}
          </div>
        )}

        {/* Slot for match reasons (develop's ListingCard) */}
        {children}

        <div className="mt-auto flex items-center gap-2 pt-1">
          {useToggleCompare ? (
            <button
              type="button"
              aria-pressed={compared}
              disabled={!compared && compFull}
              onClick={handleCompareClick}
              className={[
                'btn h-9 min-h-0 flex-1 gap-1.5 rounded-lg border text-[13px] font-medium shadow-none transition-colors',
                compared
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-base-content/15 bg-transparent text-base-content/70 hover:border-primary/40 hover:bg-primary/5 hover:text-primary disabled:opacity-40',
              ].join(' ')}
            >
              <BarChart3 size={14} strokeWidth={1.75} />
              {compared
                ? '✓ Comparing'
                : compFull
                  ? 'Compare full'
                  : 'Compare'}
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
