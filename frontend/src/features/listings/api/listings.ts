/**
 * listings.ts — the public /listings browse page data source.
 *
 * Maps the frontend ListingQueryDto onto the backend's GET /listings query and
 * adapts the rows into the ListingCardData the grid renders. It runs on the
 * server for the first page and in the browser as filters change, so it only
 * uses the public API.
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
}

export type AreaCount = { name: string; count: number };

/** Areas with published homes, biggest first, for the filter panel. */
export async function getAreas(): Promise<AreaCount[]> {
  // The backend has no area endpoint; 100 is the most it returns at once
  const result = await publicFetch<BackendPaginated<BackendListing>>(
    'listings?limit=100',
  );
  if (!result.ok) return [];
  const counts = new Map<string, number>();
  for (const { subCity } of result.data.items) {
    if (subCity) counts.set(subCity, (counts.get(subCity) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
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
    },
  };
}
