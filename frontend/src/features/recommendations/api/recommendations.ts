import { demoListings } from '@/features/listings/api/demo-listings';
import type { ListingCardData } from '@/features/listings/types/listing';

// The homes the For You page ranks. Replace with a fetch to
// `${process.env.NEXT_PUBLIC_API_URL}/recommendations` (which takes
// preferredCity, propertyType and maxBudget) once the endpoint returns data.
export async function getRecommendationCandidates(): Promise<ListingCardData[]> {
  return demoListings;
}
