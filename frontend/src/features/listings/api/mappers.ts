// Maps the backend ListingResponse into the shapes the existing UI renders.
// Keeping the mapping here means pages and components do not need to learn the
// backend response format.
import type {
  BackendListing,
  BackendRecommendation,
} from '@/types/backend';
import type { ListingCardData, ListingDetail } from '../types/listing';
import { finishingLabel, propertyTypeLabel } from '../types/options';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&q=80&auto=format&fit=crop';

/** Listing images store either a full URL or a storage fileRef. */
export function listingImageUrl(
  fileRef: string | undefined | null,
): string | undefined {
  if (!fileRef) return undefined;
  return /^https?:\/\//.test(fileRef) || fileRef.startsWith('/') ? fileRef : undefined;
}

function imagesOf(listing: BackendListing): string[] {
  const urls = (listing.images ?? [])
    .map((image) => listingImageUrl(image.fileRef))
    .filter((url): url is string => Boolean(url));
  return urls.length > 0 ? urls : [FALLBACK_IMAGE];
}

export function toCardData(listing: BackendListing): ListingCardData {
  return {
    id: listing.id,
    title: listing.title,
    price: Number(listing.totalPrice),
    currency: listing.currency,
    propertyType: propertyTypeLabel(listing.propertyType),
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    squareMeters: Number(listing.sizeM2),
    address: listing.areaOrAddress,
    subCity: listing.subCity || listing.areaOrAddress,
    city: listing.city,
    images: imagesOf(listing),
    companyName: listing.company?.legalName ?? 'HomeBridge partner',
    paymentTerms: listing.paymentTerms,
    pricePerSqm: Number(listing.pricePerM2),
    finishingLevel: finishingLabel(listing.finishingLevel),
  };
}

export function toDetail(listing: BackendListing): ListingDetail {
  return {
    ...toCardData(listing),
    description: listing.description,
    agentId: listing.agent?.id,
    agentName: listing.agent?.fullName ?? 'HomeBridge agent',
    agentPhone: listing.agent?.phone ?? '',
  };
}

export type RecommendationCardData = ListingCardData & {
  createdAt: string;
  matchScore: number;
  matchReasons: string[];
  userRating: boolean | null;
};

export function recommendationToCard(
  recommendation: BackendRecommendation,
): RecommendationCardData {
  return {
    ...toCardData(recommendation),
    createdAt: recommendation.createdAt,
    matchScore: recommendation.score,
    matchReasons: recommendation.matchReasons ?? [],
    userRating: recommendation.userRating ?? null,
  };
}
