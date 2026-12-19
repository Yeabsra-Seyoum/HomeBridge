// Featured listings on the home page: the newest approved listings from
// GET /listings. Falls back to the bundled demo data offline.
import type { BackendListing, BackendPaginated } from '@/types/backend';
import { serverGet } from '@/lib/server/api';
import { demoListings } from './demo-listings';
import { toCardData } from './mappers';
import type { ListingCardData } from '../types/listing';

const FEATURED_COUNT = 8;

export async function getFeaturedListings(): Promise<ListingCardData[]> {
  const data = await serverGet<BackendPaginated<BackendListing>>('listings', {
    page: 1,
    limit: FEATURED_COUNT,
    sortBy: 'createdAt',
    sortOrder: 'DESC',
  });
  if (data && Array.isArray(data.items) && data.items.length > 0) {
    return data.items.map(toCardData);
  }
  return demoListings.slice(0, FEATURED_COUNT);
}
