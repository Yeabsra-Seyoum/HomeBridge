import type { Metadata } from 'next';
import { getSavedPreferences } from '@/features/recommendations/api/preferences';
import { getRecommendations } from '@/features/recommendations/api/recommendations';
import ForYou from '@/features/recommendations/components/ForYou';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'For You | HomeBridge' };

export default async function RecommendationsPage() {
  const [recommendations, preferences] = await Promise.all([
    getRecommendations(),
    getSavedPreferences(),
  ]);
  return (
    <ForYou recommendations={recommendations} saved={preferences} />
  );
}
