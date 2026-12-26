'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import {
  BadgeCheck,
  MapPin,
  Bed,
  Bath,
  BarChart3,
  Building2,
  Heart,
} from 'lucide-react';

import { AppButton } from '../../Blocks/Button/AppButton';
import { Icon } from '../../ui/Icon';

import type { PropertyCardProps } from './types';

const compareButtonClass =
  '!h-9 !min-h-0 !flex-1 !gap-1.5  !border-base-content/15 !bg-transparent !px-3 !text-[13px] !font-medium !text-base-content/70 !shadow-none hover:!border-[#1877e8]/40 hover:!bg-[#1877e8]/8 hover:!text-[#1877e8]';

const compareAddedClass =
  '!h-9 !min-h-0 !flex-1 !gap-1.5 !border-[#1877e8] !bg-[#1877e8]/10 !px-3 !text-[13px] !font-semibold !text-[#1877e8] !shadow-none';

export function PropertyCard({
  listing,
  compare,
  badge,
  favorite,
  onViewDetails,
  onImageError,
  children,
  mobileList = false,
  mobileCompact = false,
}: PropertyCardProps) {
  const imageSources = listing.imageUrls?.length ? listing.imageUrls : listing.imageUrl ? [listing.imageUrl] : [];
  const images = [...new Set(imageSources.filter(Boolean))];
  const imageCount = images.length;
  const [imageIndex, setImageIndex] = useState(0);
  const [isCardHovered, setIsCardHovered] = useState(false);
  const activeImageIndex = imageCount ? imageIndex % imageCount : 0;
  const mobileActionClass = mobileCompact
    ? 'max-[767px]:!h-7 max-[767px]:!min-h-0 max-[767px]:!gap-1 max-[767px]:!px-1 max-[767px]:!text-[10px]'
    : '';

  useEffect(() => {
    if (imageCount <= 1) return;
    const timer = window.setInterval(() => {
      setImageIndex((current) => (current + 1) % imageCount);
    }, isCardHovered ? 2000 : 10000);
    return () => window.clearInterval(timer);
  }, [imageCount, isCardHovered]);

  return (
    <article
      onMouseEnter={() => setIsCardHovered(true)}
      onMouseLeave={() => setIsCardHovered(false)}
      className={`group flex flex-col overflow-hidden rounded-xl border bg-base-100 transition-colors duration-200 hover:border-[#1877e8]/50 hover:bg-base-200/40 ${mobileList ? 'max-[767px]:flex-row' : ''} ${mobileCompact ? 'max-[767px]:rounded-lg' : ''} ${
        compare?.added ? 'border-[#1877e8]' : 'border-base-content/10'
      }`}
    >

      {/* Property Image */}
      {/* Property Image */}
<div className={`relative flex h-52 w-full items-center justify-center overflow-hidden bg-base-200 ${mobileCompact && !mobileList ? 'max-[767px]:h-28' : ''} ${mobileList ? 'max-[767px]:h-auto max-[767px]:min-h-0 max-[767px]:w-[36%] max-[767px]:max-w-36 max-[767px]:shrink-0' : ''}`}>

  {images.length ? images.map((imageUrl, index) => (
    <div
      key={imageUrl}
      aria-hidden={index !== activeImageIndex}
      className="absolute inset-0 transition-transform duration-700 ease-in-out"
      style={{ transform: `translateX(${(index - activeImageIndex) * 100}%)` }}
    >
      <Image
        src={imageUrl}
        alt={index === activeImageIndex ? listing.title : ''}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
        unoptimized
        className="object-cover transition-transform duration-300 group-hover:scale-105"
        onError={() => onImageError?.(imageUrl)}
      />
    </div>
  )) : (
    <Icon
      name="home"
      size={90}
      className="text-base-content/20"
      aria-label="No property image available"
    />
  )}

  {/* Verified Badge */}
  {listing.verified && (
    <span className={`absolute left-3 top-3 z-10 flex items-center gap-1 rounded-md border border-[#1877e8]/20 bg-[#1877e8]/10 px-2 py-1 text-[11px] font-semibold text-[#1877e8] backdrop-blur-sm ${mobileCompact ? 'max-[767px]:left-1.5 max-[767px]:top-1.5 max-[767px]:px-1 max-[767px]:py-0.5 max-[767px]:text-[9px]' : ''}`}>
      <BadgeCheck size={12} strokeWidth={2.25} />
      Verified
    </span>
  )}

  {/* Listing Type */}
  {badge ?? (
    <span className={`absolute right-3 top-3 z-10 rounded-md border border-base-content/10 bg-base-100/90 px-2 py-1 text-[11px] font-semibold text-base-content backdrop-blur-sm ${mobileCompact ? 'max-[767px]:right-1.5 max-[767px]:top-1.5 max-[767px]:px-1 max-[767px]:py-0.5 max-[767px]:text-[9px]' : ''}`}>
      {listing.type === 'rent' ? 'For Rent' : 'For Sale'}
    </span>
  )}

  {favorite && (
    <button type="button" aria-label={favorite.saved ? 'Remove from favorites' : 'Save to favorites'} aria-pressed={favorite.saved} onClick={favorite.onToggle} className={`absolute right-3 bottom-3 z-10 grid size-9 place-items-center rounded-full bg-white shadow transition hover:scale-105 ${mobileCompact ? 'max-[767px]:right-1.5 max-[767px]:bottom-1.5 max-[767px]:size-7' : ''} ${favorite.saved ? 'text-rose-600' : 'text-slate-600'}`}>
      <Heart size={18} fill={favorite.saved ? 'currentColor' : 'none'} />
    </button>
  )}

</div>

      {/* Property Information */}
      <div className={`flex min-w-0 flex-1 flex-col gap-3 p-5 ${mobileCompact ? 'max-[767px]:gap-1.5 max-[767px]:p-2' : ''} ${mobileList ? 'max-[767px]:gap-2 max-[767px]:p-2' : ''}`}>

        {/* Location */}
        <div className={`flex min-w-0 items-center gap-1.5 text-xs text-base-content/50 ${mobileCompact ? 'max-[767px]:text-[10px]' : ''}`}>
          <MapPin size={12} strokeWidth={2} />
          <span className={mobileList ? 'truncate' : ''}>{listing.neighborhood}</span>
        </div>

        {/* Title */}
        <h3 className={`text-[15px] font-semibold leading-snug text-[#1877e8] transition-colors duration-200 ${mobileCompact ? 'max-[767px]:line-clamp-2 max-[767px]:text-xs' : ''} ${mobileList ? 'max-[767px]:line-clamp-2' : ''}`}>
          {listing.title}
        </h3>

        {/* Price */}
        <p className={`text-lg font-bold tracking-tight text-base-content ${mobileCompact ? 'max-[767px]:text-sm' : ''}`}>
          {listing.price}{' '}
          <span className="text-sm font-normal text-base-content/50">
            {listing.priceLabel}
          </span>
        </p>

        {/* The same price facts, in the same order, as the detail page and
            the comparison (FR-021). */}
        <p className={`-mt-2 text-xs text-base-content/60 ${mobileCompact ? 'max-[767px]:mt-0 max-[767px]:text-[10px]' : ''}`}>
          {listing.sqm} m²{listing.pricePerSqm && ` · ${listing.pricePerSqm}`}
        </p>
        {listing.paymentTerms && (
          <p className={`-mt-2 line-clamp-2 text-xs text-base-content/70 ${mobileCompact ? 'max-[767px]:mt-0 max-[767px]:line-clamp-1 max-[767px]:text-[10px]' : ''}`}>
            {listing.paymentTerms}
          </p>
        )}

        {/* Property Features */}
        <div className={`flex items-center gap-4 border-t border-base-content/10 pt-3 text-xs text-base-content/60 ${mobileCompact ? 'max-[767px]:flex-wrap max-[767px]:gap-x-2 max-[767px]:gap-y-1 max-[767px]:pt-1.5 max-[767px]:text-[10px]' : ''} ${mobileList ? 'max-[767px]:flex-wrap max-[767px]:gap-x-2 max-[767px]:gap-y-1 max-[767px]:pt-2' : ''}`}>

          <span className="flex items-center gap-1.5">
            <Bed size={13} strokeWidth={1.75} />
            {listing.beds} Beds
          </span>

          <span className="flex items-center gap-1.5">
            <Bath size={13} strokeWidth={1.75} />
            {listing.baths} Baths
          </span>

        </div>

        {listing.companyName && (
          <div className={`flex flex-col gap-1 text-xs text-base-content/70 ${mobileCompact ? 'max-[767px]:hidden' : ''}`}>
            <span className="flex items-center gap-1.5">
              <Building2 size={13} strokeWidth={1.75} />
              {listing.companyName}
            </span>
          </div>
        )}

        {mobileCompact ? <div className="max-[767px]:hidden">{children}</div> : children}

        {/* Actions */}
        <div className={`mt-auto flex items-center gap-2 pt-1 ${mobileCompact ? 'max-[767px]:gap-1 max-[767px]:pt-0' : ''} ${mobileList ? 'max-[767px]:gap-1' : ''}`}>
          {compare ? (
            <AppButton
              variant="secondary"
              size="md"
              className={`${compare.added ? compareAddedClass : compareButtonClass} ${mobileActionClass}`}
              aria-pressed={compare.added}
              disabled={!compare.added && compare.disabled}
              onClick={compare.onToggle}
            >
              <BarChart3 size={14} strokeWidth={1.75} />
              {compare.added
                ? 'Added'
                : compare.disabled
                  ? 'Compare full'
                  : 'Compare'}
            </AppButton>
          ) : (
<AppButton
            href={`/compare?add=${listing.id}`}
            variant="secondary"
            size="md"
            className={`${compareButtonClass} ${mobileActionClass}`}
            title="Add to compare"
          >
            <BarChart3 size={14} strokeWidth={1.75} />
            Compare
          </AppButton>
          )}
          <AppButton
            href={`/listings/${listing.id}`}
            variant="primary"
            size="md"
            className={`!h-9 !min-h-0 flex-1 !border-[#1877e8] !bg-[#1877e8] !text-[13px] !font-semibold !text-white !shadow-none hover:!border-[#1267ca] hover:!bg-[#1267ca] ${mobileActionClass}`}
            onClick={onViewDetails}
          >
            View Details
          </AppButton>

          

        </div>
      </div>
    </article>
  );
}
