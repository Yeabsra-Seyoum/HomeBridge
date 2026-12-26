// Featured listings on the home page: the newest published listings from
// GET /listings. null means they could not be loaded.
import type { BackendListing, BackendPaginated } from '@/types/backend';
import { publicFetch } from '@/lib/public-api';
import type { ListingCardData } from '../types/listing';
import { toCardData } from './mappers';

const FEATURED_COUNT = 8;

export async function getFeaturedListings(): Promise<ListingCardData[] | null> {
  const result = await publicFetch<BackendPaginated<BackendListing>>(
    `listings?page=1&limit=${FEATURED_COUNT}&sortBy=createdAt&sortOrder=DESC`,
  );
  return result.ok ? result.data.items.map(toCardData) : null;
}
