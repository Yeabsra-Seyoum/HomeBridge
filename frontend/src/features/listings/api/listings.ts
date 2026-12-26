/**
 * listings.ts — the public /listings browse page data source.
 *
 * Maps the frontend ListingQueryDto onto the backend's GET /listings query and
 * adapts the rows into the ListingCardData the grid renders. It runs on the
 * server for the first page and in the browser as filters change, so it only
 * uses the public API. Facets are derived from the returned rows because the
 * backend has no facet endpoint.
 */
import type { BackendListing, BackendPaginated } from '@/types/backend';
import { publicFetch } from '@/lib/public-api';
import type { ListingCardData } from '../types/listing';
import type { ListingQueryDto } from '../types/query';
import { toCardData } from './mappers';

const PAGE_SIZE = 9;

export interface ListingsPage {
  items: ListingCardData[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  /** Per-neighbourhood counts for the filter rail facets. */
  facets: {
    neighbourhoods: Array<{ name: string; count: number }>;
    propertyTypes: Array<{ name: string; count: number }>;
    bedroomCounts: Array<{ beds: number; count: number }>;
  };
}

/** Build neighbourhood→count facets from a set of listing cards. */
function buildFacets(listings: ListingCardData[]): ListingsPage['facets'] {
  const nbMap = new Map<string, number>();
  const ptMap = new Map<string, number>();
  const bedMap = new Map<number, number>();
  for (const l of listings) {
    nbMap.set(l.address, (nbMap.get(l.address) ?? 0) + 1);
    ptMap.set(l.propertyType, (ptMap.get(l.propertyType) ?? 0) + 1);
    bedMap.set(l.bedrooms, (bedMap.get(l.bedrooms) ?? 0) + 1);
  }
  return {
    neighbourhoods: [...nbMap.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    propertyTypes: [...ptMap.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    bedroomCounts: [...bedMap.entries()]
      .map(([beds, count]) => ({ beds, count }))
      .sort((a, b) => a.beds - b.beds),
  };
}

const SORTS: Record<string, { sortBy: string; sortOrder: 'ASC' | 'DESC' }> = {
  price_asc: { sortBy: 'totalPrice', sortOrder: 'ASC' },
  price_desc: { sortBy: 'totalPrice', sortOrder: 'DESC' },
  price_sqm: { sortBy: 'pricePerM2', sortOrder: 'ASC' },
};

/** Translate the frontend filter/sort vocabulary to the backend's. */
export function toBackendQuery(q: ListingQueryDto) {
  return {
    page: q.page ?? 1,
    limit: PAGE_SIZE,
    search: q.area,
    bedrooms: q.beds,
    minPrice: q.min,
    maxPrice: q.max,
    minSize: q.smin,
    maxSize: q.smax,
    propertyType: q.ptype,
    finishingLevel: q.finish,
    ...(SORTS[q.sort ?? ''] ?? { sortBy: 'createdAt', sortOrder: 'DESC' }),
  };
}

export type ListingsResult =
  | { ok: true; page: ListingsPage }
  | { ok: false; message: string };

/** Fetch a page of listings matching the given query. */
export async function getListingsPage(
  q: ListingQueryDto,
): Promise<ListingsResult> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(toBackendQuery(q))) {
    if (value !== undefined) params.set(key, String(value));
  }
  const result = await publicFetch<BackendPaginated<BackendListing>>(
    `listings?${params}`,
  );
  if (!result.ok) return { ok: false, message: result.message };

  const items = result.data.items.map(toCardData);
  return {
    ok: true,
    page: {
      items,
      total: result.data.total,
      page: result.data.page,
      pageSize: result.data.limit,
      totalPages: Math.max(1, result.data.totalPages),
      facets: buildFacets(items),
    },
  };
}
