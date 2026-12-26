// The homes the For You page shows, from GET /recommendations. The backend
// ranks them from the buyer's preferences and activity (SDD 7.6).
import type {
  BackendPaginated,
  BackendRecommendation,
} from '@/types/backend';
import { getServerToken } from '@/lib/server/api';
import { backendFetch } from '@/features/auth/server/backend';
import {
  recommendationToCard,
  type RecommendationCardData,
} from '@/features/listings/api/mappers';

const MAX_RECOMMENDATIONS = 24;

export async function getRecommendations(): Promise<RecommendationCardData[]> {
  const token = await getServerToken();
  const result = await backendFetch<BackendPaginated<BackendRecommendation>>(
    'recommendations',
    {
      token: token ?? undefined,
      query: { page: 1, limit: MAX_RECOMMENDATIONS },
    },
  );
  // Handled by the error page: an outage must not look like "no matches".
  if (!result.ok) {
    throw new Error(`Recommendations could not be loaded (${result.status})`);
  }
  return result.data.items.map(recommendationToCard);
}
