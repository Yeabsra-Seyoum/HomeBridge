// Single listings from the public GET /listings/:id, usable on the server and
// in the browser, plus the similar listings under the detail page.
import type { BackendListing, BackendPaginated } from '@/types/backend';
import { publicFetch, type PublicResult } from '@/lib/public-api';
import type { ListingCardData, ListingDetail } from '../types/listing';
import { toCardData, toDetail } from './mappers';

const fetchListing = (id: string) =>
  publicFetch<BackendListing>(`listings/${encodeURIComponent(id)}`);

export async function getListingCard(
  id: string,
): Promise<PublicResult<ListingCardData>> {
  const result = await fetchListing(id);
  return result.ok ? { ok: true, data: toCardData(result.data) } : result;
}

/** 400 is an id that is not a UUID, so it can't exist either. */
export const isMissing = (result: { ok: boolean; status?: number }) =>
  !result.ok && (result.status === 404 || result.status === 400);

export type ListingPageData = {
  listing: ListingDetail;
  similar: ListingCardData[];
};

/**
 * A listing with up to `count` others of the same property type. Returns null
 * when it does not exist, and throws when it could not be loaded, so an outage
 * is never shown as "not found".
 */
export async function getListingPageData(
  id: string,
  count = 3,
): Promise<ListingPageData | null> {
  const result = await fetchListing(id);
  if (!result.ok) {
    if (isMissing(result)) return null;
    throw new Error(`Listing could not be loaded (${result.status})`);
  }
  const others = await publicFetch<BackendPaginated<BackendListing>>(
    `listings?page=1&limit=${count + 1}&propertyType=${result.data.propertyType}`,
  );
  return {
    listing: toDetail(result.data),
    similar: others.ok
      ? others.data.items
          .filter((item) => item.id !== id)
          .slice(0, count)
          .map(toCardData)
      : [],
  };
}
