'use client';

/**
 * FeaturedListings — homepage "Recent Verified Listings" section.
 *
 * Uses the shared PropertyCard (heart save, compare toggle, semantic tokens)
 * instead of a bespoke card, so the homepage and /listings look identical.
 */

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PropertyCard } from '@/components/Blocks/PropertyCard';
import type { PropertyCardListing } from '@/components/Blocks/PropertyCard';

// Re-export so page.tsx can import the type from one place.
export type { PropertyCardListing as Listing };

interface FeaturedListingsProps {
  listings: PropertyCardListing[];
}

export default function FeaturedListings({ listings }: FeaturedListingsProps) {
  return (
    <section className="bg-base-100 py-16 max-[520px]:py-10">
      <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] max-[520px]:w-[calc(100%-20px)]">

        {/* ── Section header ── */}
        <div className="mb-10 flex items-end justify-between gap-4 max-[520px]:mb-7">
          <div className="flex flex-col gap-2">
            <h2 className="text-[clamp(22px,3.5vw,34px)] font-extrabold tracking-tight text-base-content">
              Recent Verified Listings
            </h2>
            <p className="text-[14px] text-base-content/55">
              Every property below has passed our title deed audit.
            </p>
          </div>

          {/* Desktop "Browse all" */}
          <Link
            href="/listings"
            className="hidden shrink-0 items-center gap-1.5 text-[13px] font-semibold
              text-primary no-underline transition-all hover:gap-2.5 sm:flex"
          >
            Browse all properties
            <ArrowRight size={14} strokeWidth={2.25} />
          </Link>
        </div>

        {/* ── Card grid ── */}
        {listings.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((listing) => (
              <PropertyCard
                key={listing.id}
                listing={listing}
                interactiveCompare
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed
            border-base-content/15 bg-base-200/40 py-14 text-center">
            <p className="text-base-content/50 text-sm">No verified listings yet. Check back soon.</p>
          </div>
        )}

        {/* ── Mobile "Browse all" ── */}
        <div className="mt-8 flex justify-center sm:hidden">
          <Link
            href="/listings"
            className="inline-flex items-center gap-2 rounded-lg border border-base-content/15
              bg-transparent px-5 py-2.5 text-[13px] font-semibold text-base-content
              no-underline transition-colors hover:border-primary/30 hover:text-primary"
          >
            Browse all properties <ArrowRight size={14} strokeWidth={2.25} />
          </Link>
        </div>

      </div>
    </section>
  );
}
