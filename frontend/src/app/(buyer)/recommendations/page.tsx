import type { Metadata } from 'next';
import { getRecommendationCandidates } from '@/features/recommendations/api/recommendations';
import ForYou from '@/features/recommendations/components/ForYou';

export const metadata: Metadata = { title: 'For You | HomeBridge' };

export default async function RecommendationsPage() {
  const listings = await getRecommendationCandidates();

  return <ForYou listings={listings} />;
}
