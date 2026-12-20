'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PropertyCard } from '@/components/Blocks/PropertyCard/PropertyCard';
import { Icon } from '@/components/ui/Icon';
import {
  toggleComparedProperty,
  useIsCompared,
  useIsComparisonFull,
} from '@/lib/comparison-store';
import type { ListingMatch } from '@/features/recommendations/types/preferences';
import type { ListingCardData } from '../types/listing';
import {
  useSavedPropertyIds,
  toggleSavedProperty,
} from '@/lib/saved-store';
import { useAuthContext, useApiClient } from '@/providers/AuthProvider';
import { recordListingView } from '@/features/recommendations/lib/discovery-store';
import { useToast } from '@/components/Blocks/ToastNotification';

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
  onCompareToggle?: () => void;
}) {
  const router = useRouter();
  const compared = useIsCompared(listing.id);
  const comparisonFull = useIsComparisonFull();
  const savedIds = useSavedPropertyIds();
  const { status, user } = useAuthContext();
  const api = useApiClient();
  const { showToast } = useToast();
  const image = listing.images.find((imageUrl) => imageUrl);

  async function handleFavoriteToggle() {
    // Guest: show a friendly prompt then redirect to login.
    if (status !== 'authed') {
      showToast('Sign in to save properties to your list.', 'info', 3500);
      await new Promise((r) => setTimeout(r, 600));
      router.push(`/login?next=${encodeURIComponent(`/listings/${listing.id}`)}`);
      return;
    }

    const wasSaved = savedIds.includes(listing.id);
    // Optimistic local update so the heart reacts instantly.
    toggleSavedProperty(listing.id, `/listings/${listing.id}`, true);
    if (user?.role !== 'BUYER') return;
    const response = wasSaved
      ? await api.del(`listings/${listing.id}/save`)
      : await api.post(`listings/${listing.id}/save`);
    if (!response.success) {
      // Revert on failure so the UI matches the backend.
      toggleSavedProperty(listing.id, undefined, true);
    }
  }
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
        imageUrl: image,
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
      favorite={{ saved: savedIds.includes(listing.id), onToggle: handleFavoriteToggle }}
      onViewDetails={() => recordListingView(listing.id)}
      badge={
        match && match.score >= 60 && (
          <span title={match.reasons.join(' · ') || undefined} className={`absolute top-3 right-14 z-10 rounded-md px-2 py-1 text-[11px] font-semibold ${match.score >= 90 ? 'bg-slate-950 text-white' : 'bg-white/95 text-slate-800'}`}>
            {match.score}% match
          </span>
        )
      }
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
