import type { ListingCardData } from '@/features/listings/types/listing';
import type { ListingMatch, Preferences } from '../types/preferences';

export type RankedListing = { listing: ListingCardData; match: ListingMatch };

export function hasPreferences(preferences: Preferences) {
  return Boolean(
    preferences.preferredArea || preferences.propertyType || preferences.maxBudget,
  );
}

// Scores a listing on the same criteria as the backend: location, price and
// property type. Each preference the buyer set counts equally.
export function matchListing(
  listing: ListingCardData,
  preferences: Preferences,
): ListingMatch {
  const checks: { set: boolean; met: boolean; reason: string }[] = [
    {
      set: Boolean(preferences.preferredArea),
      met: listing.address === preferences.preferredArea,
      reason: `In ${listing.address}`,
    },
    {
      set: Boolean(preferences.maxBudget),
      met: listing.price <= (preferences.maxBudget ?? 0),
      reason: 'Within budget',
    },
    {
      set: Boolean(preferences.propertyType),
      met: listing.propertyType === preferences.propertyType,
      reason: listing.propertyType,
    },
  ];

  const active = checks.filter((check) => check.set);
  const met = active.filter((check) => check.met);

  return {
    score: active.length === 0 ? 0 : Math.round((met.length / active.length) * 100),
    reasons: met.map((check) => check.reason),
  };
}

// Best match first; cheaper homes first when scores are equal.
export function rankListings(
  listings: ListingCardData[],
  preferences: Preferences,
): RankedListing[] {
  return listings
    .map((listing) => ({ listing, match: matchListing(listing, preferences) }))
    .sort((a, b) => b.match.score - a.match.score || a.listing.price - b.listing.price);
}
