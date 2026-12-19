/**
 * listings.ts — the public /listings browse page data source.
 *
 * Maps the frontend ListingQueryDto onto the backend ListingQueryDto
 * (GET /listings) and adapts the paginated ListingResponse rows into the
 * ListingCardData the grid renders. This module is deliberately isomorphic —
 * ExploreClient re-fetches pages in the browser as filters change — so it uses
 * plain fetch against the public endpoint instead of the cookie-bearing
 * server-only client. Facets are derived from the returned rows because the
 * backend has no facet endpoint, and the bundled demo data keeps the grid
 * populated when the backend cannot be reached at all.
 */
import type { BackendListing, BackendPaginated } from '@/types/backend';
import type { ListingCardData } from '../types/listing';
import type { ListingQueryDto } from '../types/query';
import { demoListings } from './demo-listings';
import { toCardData } from './mappers';

const PAGE_SIZE = 9;
const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&q=80&auto=format&fit=crop';

// The public listings endpoint needs no token; the same URL works from the
// server and from the browser.
const LISTINGS_API_URL = (
  process.env.NEXT_PUBLIC_API_URL?.startsWith('http')
    ? process.env.NEXT_PUBLIC_API_URL
    : process.env.BACKEND_API_URL || ''
) || 'http://localhost:4000/api/v1';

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

/** Translate the frontend filter/sort vocabulary to the backend's. */
function toBackendQuery(q: ListingQueryDto) {
  const sortBy =
    q.sort === 'price_asc' || q.sort === 'price_desc'
      ? 'totalPrice'
      : q.sort === 'price_sqm'
        ? 'totalPrice'
        : 'createdAt';
  const sortOrder =
    q.sort === 'price_asc' ? 'ASC' : q.sort === 'newest' ? 'DESC' : 'DESC';
  return {
    page: q.page ?? 1,
    limit: PAGE_SIZE,
    search: q.area,
    bedrooms: q.beds,
    minPrice: q.min,
    maxPrice: q.max,
    propertyType: q.ptype
      ? String(q.ptype).toUpperCase().replace(/[\s-]+/g, '_')
      : undefined,
    sortBy,
    sortOrder,
  };
}

/** Demo fallback keeps the grid populated when the backend is unreachable. */
function demoPage(q: ListingQueryDto): ListingsPage {
  let items = demoListings.slice();
  if (q.area) {
    const needle = q.area.toLowerCase();
    items = items.filter(
      (l) =>
        l.address.toLowerCase().includes(needle) ||
        l.title.toLowerCase().includes(needle) ||
        l.city.toLowerCase().includes(needle),
    );
  }
  if (q.beds !== undefined) items = items.filter((l) => l.bedrooms >= q.beds!);
  if (q.min !== undefined) items = items.filter((l) => l.price >= q.min!);
  if (q.max !== undefined) items = items.filter((l) => l.price <= q.max!);
  if (q.ptype) {
    items = items.filter(
      (l) => l.propertyType.toLowerCase() === q.ptype!.toLowerCase(),
    );
  }
  switch (q.sort ?? 'recommended') {
    case 'price_asc':
      items.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      items.sort((a, b) => b.price - a.price);
      break;
    case 'price_sqm':
      items.sort((a, b) => a.price / a.squareMeters - b.price / b.squareMeters);
      break;
    case 'newest':
      items.reverse();
      break;
  }
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(q.page ?? 1, 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  return {
    items: items.slice(start, start + PAGE_SIZE),
    total,
    page,
    pageSize: PAGE_SIZE,
    totalPages,
    facets: buildFacets(demoListings),
  };
}

/** GET /listings with the mapped query; null whenever the request fails. */
async function fetchListingsPage(
  q: ListingQueryDto,
): Promise<BackendPaginated<BackendListing> | null> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(toBackendQuery(q))) {
    if (value === undefined) continue;
    params.set(key, String(value));
  }
  try {
    const response = await fetch(`${LISTINGS_API_URL}/listings?${params}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const json = (await response.json()) as {
      success?: boolean;
      data?: BackendPaginated<BackendListing>;
    };
    return json?.data ?? null;
  } catch {
    return null;
  }
}

/**
 * Fetch a page of listings matching the given query.
 *
 * Returns the demo page when the backend is unreachable so the UI can show a
 * populated grid instead of an error state.
 */
export async function getListingsPage(
  q: ListingQueryDto,
): Promise<ListingsPage> {
  const data = await fetchListingsPage(q);
  if (!data) return demoPage(q);
  const items = (data.items ?? []).map(toCardData);
  for (const card of items) {
    if (card.images.length === 0) card.images = [FALLBACK_IMAGE];
  }
  const totalPages = Math.max(1, data.totalPages ?? 1);
  return {
    items,
    total: data.total ?? items.length,
    page: Math.min(data.page ?? 1, totalPages),
    pageSize: data.limit ?? PAGE_SIZE,
    totalPages,
    facets: buildFacets(items),
  };
}
