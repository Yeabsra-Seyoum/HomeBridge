'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import {
  toggleComparedProperty,
  useIsCompared,
  useIsComparisonFull,
} from '@/lib/comparison-store';
import type { ListingMatch } from '@/features/recommendations/types/preferences';
import type { ListingCardData } from '../types/listing';

const numberFormat = new Intl.NumberFormat('en-US');

function formatMoney(amount: number, currency: string) {
  return `${currency} ${numberFormat.format(Math.round(amount))}`;
}

function countLabel(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export default function ListingCard({
  listing,
  match,
}: {
  listing: ListingCardData;
  // Shown on the For You page: match score badge and the reasons it matched.
  match?: ListingMatch;
}) {
  const compared = useIsCompared(listing.id);
  const comparisonFull = useIsComparisonFull();
  const href = `/listings/${listing.id}`;
  const image = listing.images[0];
  // Remember which photo failed (offline, broken link) and show the icon instead.
  const [failedImage, setFailedImage] = useState<string>();
  const showImage = image !== undefined && image !== failedImage;
  const pricePerSquareMeter = listing.price / listing.squareMeters;

  return (
    <article
      className={`card bg-base-100 border transition-[border-color,box-shadow] duration-150 hover:shadow-lg ${
        compared ? 'border-primary' : 'border-base-content/10'
      }`}
    >
      <figure className="relative h-52 bg-base-200 text-base-content/40">
        {showImage ? (
          <Image
            src={image}
            alt={`${listing.title} in ${listing.address}`}
            fill
            unoptimized
            className="object-cover"
            onError={() => setFailedImage(image)}
          />
        ) : (
          <Icon name="story" size={40} />
        )}
        <span className="badge badge-success absolute top-3 left-3 gap-1.5 font-semibold">
          <Icon name="shield" size={14} />
          Verified
        </span>
        {match && (
          <span className="badge badge-primary absolute top-3 right-3 font-semibold">
            {match.score}% match
          </span>
        )}
      </figure>

      <div className="card-body gap-2 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="text-[22px] font-extrabold tracking-[-0.5px]">
            {formatMoney(listing.price, listing.currency)}
          </p>
          <p className="text-right text-[13px] text-base-content/70">
            {formatMoney(pricePerSquareMeter, listing.currency)} / m²
          </p>
        </div>

        <h3 className="card-title text-base leading-snug">
          <Link
            href={href}
            className="text-base-content no-underline hover:text-primary"
          >
            {listing.title}
          </Link>
        </h3>

        <p className="flex items-center gap-1.5 text-sm text-base-content/70">
          <Icon name="location" size={15} />
          {listing.address}, {listing.city}
        </p>

        <ul className="mt-1 flex flex-wrap gap-2 text-[13px] font-medium">
          <li className="badge badge-ghost gap-1.5">
            <Icon name="bed" size={14} />
            {listing.bedrooms === 0
              ? 'Studio'
              : countLabel(listing.bedrooms, 'bed')}
          </li>
          <li className="badge badge-ghost gap-1.5">
            <Icon name="bath" size={14} />
            {countLabel(listing.bathrooms, 'bath')}
          </li>
          <li className="badge badge-ghost gap-1.5">
            <Icon name="area" size={14} />
            {listing.squareMeters} m²
          </li>
        </ul>

        {match && match.reasons.length > 0 && (
          <ul
            aria-label="Why it matches"
            className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-medium text-base-content/80"
          >
            {match.reasons.map((reason) => (
              <li key={reason} className="flex items-center gap-1">
                <span className="text-success">
                  <Icon name="check" size={14} />
                </span>
                {reason}
              </li>
            ))}
          </ul>
        )}

        {listing.paymentTerms && (
          <p className="text-[13px] text-base-content/80">
            {listing.paymentTerms}
          </p>
        )}

        <div className="card-actions mt-auto items-center justify-between border-t border-base-content/10 pt-3">
          <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-base-content/80">
            <Icon name="building" size={15} />
            <span className="truncate">{listing.companyName}</span>
          </span>
          <button
            type="button"
            className={`btn btn-sm rounded-lg ${
              compared ? 'btn-primary' : 'btn-outline'
            }`}
            aria-pressed={compared}
            disabled={!compared && comparisonFull}
            onClick={() => toggleComparedProperty(listing.id)}
          >
            <Icon name="compare" size={15} />
            {compared ? 'Added' : comparisonFull ? 'Compare full' : 'Compare'}
          </button>
        </div>
      </div>
    </article>
  );
}
