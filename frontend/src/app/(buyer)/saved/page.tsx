import type { Metadata } from 'next';
import { SavedClient } from '@/features/listings/components/SavedClient';
import { serverGetPage, getServerToken } from '@/lib/server/api';
import type { BackendListing } from '@/types/backend';
import { toCardData } from '@/features/listings/api/mappers';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Saved homes | HomeBridge',
};
// The buyer's saved listings come from GET /listings/saved/all.
export default async function SavedPage() {
  const token = await getServerToken();
  const page = await serverGetPage<BackendListing>(
    'listings/saved/all',
    { page: 1, limit: 50, sortBy: 'savedAt', sortOrder: 'DESC' },
    token,
  );
  return <SavedClient listings={page.items.map(toCardData)} />;
}
