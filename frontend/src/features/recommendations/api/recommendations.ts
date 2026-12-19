// The homes the For You page ranks, from GET /recommendations. Buyer and
// admin tokens personalize the ranking server-side; other roles get the
// public ranking. Falls back to demo listings when the backend is unreachable.
import type {
  BackendPaginated,
  BackendRecommendation,
} from '@/types/backend';
import { getServerToken, serverGet } from '@/lib/server/api';
import { demoListings } from '@/features/listings/api/demo-listings';
import type { ListingCardData } from '@/features/listings/types/listing';

export async function getRecommendationCandidates(): Promise<
  ListingCardData[]
> {
  const token = await getServerToken();
  const data = await serverGet<BackendPaginated<BackendRecommendation>>(
    'recommendations',
    { page: 1, limit: 24 },
    token,
  );
  if (data && Array.isArray(data.items) && data.items.length > 0) {
    return data.items.map((recommendation) => ({
      id: recommendation.id,
      title: recommendation.title,
      price: Number(recommendation.totalPrice),
      currency: recommendation.currency,
      propertyType: recommendation.propertyType,
      bedrooms: recommendation.bedrooms,
      bathrooms: recommendation.bathrooms,
      squareMeters: Number(recommendation.sizeM2),
      address: recommendation.areaOrAddress,
      city: recommendation.city,
      images: [],
      companyName: recommendation.company?.legalName ?? 'HomeBridge partner',
      paymentTerms: recommendation.paymentTerms,
    }));
  }
  return demoListings;
}
