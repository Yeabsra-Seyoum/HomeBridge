import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BadgeCheck, MapPin, Bed, Bath, Maximize2, BarChart3 } from 'lucide-react';

export interface Listing {
  id: string;
  title: string;
  neighborhood: string;
  price: string;
  priceLabel: string;
  beds: number;
  baths: number;
  sqm: number;
  imageUrl: string;
  type: 'buy' | 'rent';
}

function ListingCard({ listing }: { listing: Listing }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-base-content/10 bg-base-100 transition-colors duration-200 hover:border-[#1877e8]/50 hover:bg-base-200/40">
      {/* Image — overflow-hidden clips the zoom inside the card frame */}
      <div className="relative h-52 w-full overflow-hidden bg-base-200">
        <Image
          src={listing.imageUrl}
          alt={listing.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          unoptimized
        />
        {/* Verified badge */}
        <span className="absolute top-3 left-3 flex items-center gap-1 rounded-md border border-[#1877e8]/20 bg-[#1877e8]/10 px-2 py-1 text-[11px] font-semibold text-[#1877e8] backdrop-blur-sm">
          <BadgeCheck size={12} strokeWidth={2.25} />
          Verified
        </span>
        {/* Listing type badge */}
        <span className="absolute top-3 right-3 rounded-md border border-base-content/10 bg-base-100/90 px-2 py-1 text-[11px] font-semibold text-base-content backdrop-blur-sm">
          {listing.type === 'rent' ? 'For Rent' : 'For Sale'}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center gap-1.5 text-xs text-base-content/50">
          <MapPin size={12} strokeWidth={2} />
          <span>{listing.neighborhood}</span>
        </div>

        <h3 className="text-[15px] font-semibold leading-snug text-base-content transition-colors duration-200 group-hover:text-[#1877e8]">
          {listing.title}
        </h3>

        <p className="text-lg font-bold tracking-tight text-base-content">
          {listing.price}{' '}
          <span className="text-sm font-normal text-base-content/50">
            {listing.priceLabel}
          </span>
        </p>

        <div className="flex items-center gap-4 border-t border-base-content/8 pt-3 text-xs text-base-content/60">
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

        <div className="mt-auto flex items-center gap-2 pt-1">
          <Link
            href={`/listings/${listing.id}`}
            className="btn h-9 min-h-0 flex-1 rounded-lg border border-[#1877e8] bg-[#1877e8] text-[13px] font-semibold text-white no-underline shadow-none transition-colors hover:border-[#1267ca] hover:bg-[#1267ca]"
          >
            View Details
          </Link>
          <Link
            href={`/compare?add=${listing.id}`}
            className="btn h-9 min-h-0 rounded-lg border border-base-content/15 bg-transparent px-3 text-[13px] font-medium text-base-content/70 shadow-none no-underline transition-colors hover:border-[#1877e8]/40 hover:bg-[#1877e8]/8 hover:text-[#1877e8]"
            title="Add to compare"
          >
            <BarChart3 size={14} strokeWidth={1.75} />
            Compare
          </Link>
        </div>
      </div>
    </article>
  );
}

interface FeaturedListingsProps {
  listings: Listing[];
}

export default function FeaturedListings({ listings }: FeaturedListingsProps) {
  return (
    <section className="bg-base-100 py-16 max-[520px]:py-10">
      <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] max-[520px]:w-[calc(100%-20px)]">

        {/* Section header */}
        <div className="mb-10 flex items-end justify-between gap-4 max-[520px]:mb-7">
          <div className="flex flex-col gap-2">
            <h2 className="text-[clamp(22px,3.5vw,34px)] font-extrabold tracking-tight text-base-content">
              Recent Verified Listings
            </h2>
            <p className="text-[14px] text-base-content/55">
              Every property below has passed our title deed audit.
            </p>
          </div>
          <Link
            href="/listings"
            className="hidden shrink-0 items-center gap-1.5 text-[13px] font-semibold text-[#1877e8] no-underline transition-all hover:gap-2.5 sm:flex"
          >
            Browse all properties{' '}
            <ArrowRight size={14} strokeWidth={2.25} />
          </Link>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>

        {/* Mobile browse-all */}
        <div className="mt-8 flex justify-center sm:hidden">
          <Link
            href="/listings"
            className="inline-flex items-center gap-2 rounded-lg border border-base-content/15 bg-transparent px-5 py-2.5 text-[13px] font-semibold text-base-content no-underline transition-colors hover:border-[#1877e8]/30 hover:text-[#1877e8]"
          >
            Browse all properties <ArrowRight size={14} strokeWidth={2.25} />
          </Link>
        </div>

      </div>
    </section>
  );
}
