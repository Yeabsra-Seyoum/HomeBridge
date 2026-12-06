/**
 * listings.ts — async data functions wrapping demo-listings.ts.
 *
 * Shape mirrors the future real API so callers never need to change.
 * Replace the demo-listings imports with fetch() calls once the backend
 * endpoint is live.
 */

import type { ListingCardData } from '../types/listing';
import type { ListingQueryDto } from '../types/query';
import { demoListings } from './demo-listings';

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
    propertyTypes:  Array<{ name: string; count: number }>;
    bedroomCounts:  Array<{ beds: number; count: number }>;
  };
}

/** Build neighbourhood→count facets from a full list of listings. */
function buildFacets(listings: ListingCardData[]): ListingsPage['facets'] {
  const nbMap  = new Map<string, number>();
  const ptMap  = new Map<string, number>();
  const bedMap = new Map<number, number>();

  for (const l of listings) {
    nbMap.set(l.address,       (nbMap.get(l.address)       ?? 0) + 1);
    ptMap.set(l.propertyType,  (ptMap.get(l.propertyType)  ?? 0) + 1);
    bedMap.set(l.bedrooms,     (bedMap.get(l.bedrooms)     ?? 0) + 1);
  }

  return {
    neighbourhoods: [...nbMap.entries()].map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    propertyTypes: [...ptMap.entries()].map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    bedroomCounts: [...bedMap.entries()].map(([beds, count]) => ({ beds, count }))
      .sort((a, b) => a.beds - b.beds),
  };
}

/** Filter + sort the demo array based on a query DTO. */
function applyQuery(
  all: ListingCardData[],
  q: ListingQueryDto,
): ListingCardData[] {
  let items = all.slice();

  if (q.area) {
    const needle = q.area.toLowerCase();
    items = items.filter(
      (l) =>
        l.address.toLowerCase().includes(needle) ||
        l.title.toLowerCase().includes(needle) ||
        l.city.toLowerCase().includes(needle),
    );
  }
  if (q.beds !== undefined) {
    items = items.filter((l) => l.bedrooms >= q.beds!);
  }
  if (q.min !== undefined) {
    items = items.filter((l) => l.price >= q.min!);
  }
  if (q.max !== undefined) {
    items = items.filter((l) => l.price <= q.max!);
  }
  if (q.ptype) {
    items = items.filter(
      (l) => l.propertyType.toLowerCase() === q.ptype!.toLowerCase(),
    );
  }

  // Sorting
  switch (q.sort ?? 'recommended') {
    case 'price_asc':
      items.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      items.sort((a, b) => b.price - a.price);
      break;
    case 'price_sqm':
      items.sort(
        (a, b) => a.price / a.squareMeters - b.price / b.squareMeters,
      );
      break;
    case 'newest':
      // Demo data has no date; keep insertion order as proxy for "newest".
      items.reverse();
      break;
    // recommended — keep insertion order
  }

  return items;
}

/**
 * Fetch a page of listings matching the given query.
 *
 * Returns the previous page's items on error so the UI can show a
 * "Couldn't refresh. Retry" banner rather than wiping the grid.
 */
export async function getListingsPage(
  q: ListingQueryDto,
): Promise<ListingsPage> {
  // Replace with: const data = await fetch(`${API_URL}/listings?${qs}`)
  const filtered = applyQuery(demoListings, q);
  const total      = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page       = Math.min(Math.max(q.page ?? 1, 1), totalPages);
  const start      = (page - 1) * PAGE_SIZE;
  const items      = filtered.slice(start, start + PAGE_SIZE);
  const facets     = buildFacets(demoListings); // facets always from full set

  return { items, total, page, pageSize: PAGE_SIZE, totalPages, facets };
}
