import Image from 'next/image';
import Link from 'next/link';

import {
  BadgeCheck,
  MapPin,
  Bed,
  Bath,
  Maximize2,
  BarChart3,
} from 'lucide-react';

import { AppButton } from '../../Blocks/Button/AppButton';
import { Icon } from '../../ui/Icon';

import type { PropertyCardProps } from './types';

export function PropertyCard({ listing }: PropertyCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-base-content/10 bg-base-100 transition-colors duration-200 hover:border-[#1877e8]/50 hover:bg-base-200/40">

      {/* Property Image */}
      {/* Property Image */}
<div className="relative flex h-52 w-full items-center justify-center overflow-hidden bg-base-200">

  {listing.imageUrl ? (
    <Image
      src={listing.imageUrl}
      alt={listing.title}
      fill
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
      className="object-cover transition-transform duration-300 group-hover:scale-105"
    />
  ) : (
    <Icon
      name="home"
      size={90}
      className="text-base-content/20"
      aria-label="No property image available"
    />
  )}

  {/* Verified Badge */}
  {listing.verified && (
    <span className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-md border border-[#1877e8]/20 bg-[#1877e8]/10 px-2 py-1 text-[11px] font-semibold text-[#1877e8] backdrop-blur-sm">
      <BadgeCheck size={12} strokeWidth={2.25} />
      Verified
    </span>
  )}

  {/* Listing Type */}
  <span className="absolute right-3 top-3 z-10 rounded-md border border-base-content/10 bg-base-100/90 px-2 py-1 text-[11px] font-semibold text-base-content backdrop-blur-sm">
    {listing.type === 'rent' ? 'For Rent' : 'For Sale'}
  </span>

</div>

      {/* Property Information */}
      <div className="flex flex-1 flex-col gap-3 p-5">

        {/* Location */}
        <div className="flex items-center gap-1.5 text-xs text-base-content/50">
          <MapPin size={12} strokeWidth={2} />
          <span>{listing.neighborhood}</span>
        </div>

        {/* Title */}
        <h3 className="text-[15px] font-semibold leading-snug text-[#1877e8] transition-colors duration-200 ">
          {listing.title}
        </h3>

        {/* Price */}
        <p className="text-lg font-bold tracking-tight text-base-content">
          {listing.price}{' '}
          <span className="text-sm font-normal text-base-content/50">
            {listing.priceLabel}
          </span>
        </p>

        {/* Property Features */}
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
<AppButton
            href={`/compare?add=${listing.id}`}
            variant="secondary"
            size="md"
            className="!h-9 !min-h-0 !gap-1.5  !border-base-content/15 !bg-transparent !px-3 !text-[13px] !font-medium !text-base-content/70 !shadow-none hover:!border-[#1877e8]/40 hover:!bg-[#1877e8]/8 hover:!text-[#1877e8]"
            title="Add to compare"
          >
            <BarChart3 size={14} strokeWidth={1.75} />
            Compare
          </AppButton>
          <AppButton
            href={`/listings/${listing.id}`}
            variant="primary"
            size="md"
            className="!h-9 !min-h-0 flex-1  !border-[#1877e8] !bg-[#1877e8] !text-[13px] !font-semibold !text-white !shadow-none hover:!border-[#1267ca] hover:!bg-[#1267ca]"
          >
            View Details
          </AppButton>

          

        </div>
      </div>
    </article>
  );
}