import type { ListingCardData } from '../types/listing';
import { demoListings } from './demo-listings';

const FEATURED_COUNT = 8;

// Replace with a fetch to `${process.env.NEXT_PUBLIC_API_URL}/listings`
// once the endpoint is ready.
export async function getFeaturedListings(): Promise<ListingCardData[]> {
  return demoListings.slice(0, FEATURED_COUNT);
}
