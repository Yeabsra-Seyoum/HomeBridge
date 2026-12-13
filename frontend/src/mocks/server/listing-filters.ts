import listingsData from '../data/listings.json';
import type { ListingCardData } from '@/features/listings/types/listing';

export type MockListing = ListingCardData & {
  features: string[];
  verified: boolean;
};

export const mockListings = listingsData as MockListing[];

export type ListingFilters = {
  minBudget?: number;
  maxBudget?: number;
  areas?: string[];
  // 4 means "4 or more".
  bedrooms?: number[];
  mustHaves?: string[];
};

export function parseFilters(params: URLSearchParams): ListingFilters {
  const number = (key: string) => {
    const value = Number(params.get(key));
    return Number.isFinite(value) && value > 0 ? value : undefined;
  };
  const list = (key: string) => {
    const values = params
      .getAll(key)
      .flatMap((value) => value.split(','))
      .filter(Boolean);
    return values.length > 0 ? values : undefined;
  };
  return {
    minBudget: number('minBudget'),
    maxBudget: number('maxBudget'),
    areas: list('areas'),
    bedrooms: list('bedrooms')
      ?.map(Number)
      .filter((value) => Number.isInteger(value)),
    mustHaves: list('mustHaves'),
  };
}

export function inBudget(listing: MockListing, filters: ListingFilters) {
  return (
    (filters.minBudget === undefined || listing.price >= filters.minBudget) &&
    (filters.maxBudget === undefined || listing.price <= filters.maxBudget)
  );
}

function hasBedrooms(listing: MockListing, bedrooms: number[] | undefined) {
  if (!bedrooms || bedrooms.length === 0) return true;
  return bedrooms.some((value) =>
    value >= 4 ? listing.bedrooms >= 4 : listing.bedrooms === value,
  );
}

// Budget, areas and bedrooms filter. Must-haves only rank (spec: homes
// without them rank lower, they don't disappear).
export function filterListings(filters: ListingFilters) {
  return mockListings.filter(
    (listing) =>
      inBudget(listing, filters) &&
      (!filters.areas || filters.areas.includes(listing.address)) &&
      hasBedrooms(listing, filters.bedrooms),
  );
}

export function matchScore(listing: MockListing, filters: ListingFilters) {
  const wanted = filters.mustHaves ?? [];
  if (wanted.length === 0) return 90 + (listing.id.length % 9);
  const met = wanted.filter((feature) =>
    listing.features.includes(feature),
  ).length;
  return Math.round(70 + (met / wanted.length) * 28);
}
