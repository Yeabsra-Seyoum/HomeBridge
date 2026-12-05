'use client';

import { useState } from 'react';
import { PropertyCard } from '@/components/Blocks/PropertyCard';
import { Icon } from '@/components/ui/Icon';
import {
  toggleComparedProperty,
  useIsCompared,
  useIsComparisonFull,
} from '@/lib/comparison-store';
import type { ListingMatch } from '@/features/recommendations/types/preferences';
import type { ListingCardData } from '../types/listing';
import { toggleFavorite, useFavorites } from '@/lib/favorites-store';
import { recordListingView } from '@/features/recommendations/lib/discovery-store';

const numberFormat = new Intl.NumberFormat('en-US');

function formatMoney(amount: number, currency: string) {
  return `${currency} ${numberFormat.format(Math.round(amount))}`;
}

// Shows a listing in the shared PropertyCard, connected to the compare store.
export default function ListingCard({
  listing,
  match,
  mobileList = false,
  mobileCompact = false,
  onCompareToggle,
}: {
  listing: ListingCardData;
  // Shown on the For You page: match score badge and the reasons it matched.
  match?: ListingMatch;
  mobileList?: boolean;
  mobileCompact?: boolean;
  // When provided, overrides the default compare toggle (e.g. to show a toast
  // when the tray is full before the toggle happens).
  onCompareToggle?: () => void;
}) {
  const compared = useIsCompared(listing.id);
  const comparisonFull = useIsComparisonFull();
  const favorites = useFavorites();
  // Skip photos that fail so the carousel can continue with the remaining images.
  const [failedImage, setFailedImage] = useState<string>();
  const images = listing.images.filter((imageUrl) => imageUrl && imageUrl !== failedImage);
  const image = images[0];

  return (
    <PropertyCard
      listing={{
        id: listing.id,
        title: listing.title,
        neighborhood: `${listing.address}, ${listing.city}`,
        price: formatMoney(listing.price, listing.currency),
        priceLabel: '',
        pricePerSqm: formatMoney(
          listing.price / listing.squareMeters,
          listing.currency,
        ),
        beds: listing.bedrooms,
        baths: listing.bathrooms,
        sqm: listing.squareMeters,
        imageUrl: image !== failedImage ? image : undefined,
        imageUrls: images,
        type: 'buy',
        verified: true,
        companyName: listing.companyName,
        paymentTerms: listing.paymentTerms,
      }}
      compare={{
        added: compared,
        disabled: comparisonFull && !compared,
        onToggle: onCompareToggle ?? (() => toggleComparedProperty(listing.id)),
      }}
      favorite={{ saved: favorites.includes(listing.id), onToggle: () => toggleFavorite(listing.id) }}
      onViewDetails={() => recordListingView(listing.id)}
      badge={
        match && match.score >= 60 && (
          <span title={match.reasons.join(' · ') || undefined} className={`absolute top-3 right-14 z-10 rounded-md px-2 py-1 text-[11px] font-semibold ${match.score >= 90 ? 'bg-slate-950 text-white' : 'bg-white/95 text-slate-800'}`}>
            {match.score}% match
          </span>
        )
      }
      onImageError={(imageUrl) => setFailedImage(imageUrl)}
      mobileList={mobileList}
      mobileCompact={mobileCompact}
    >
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
    </PropertyCard>
  );
}
