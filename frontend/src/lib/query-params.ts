/**
 * Canonical URL ↔ ListingQueryDto helpers shared across the app.
 *
 * The hero search bar, neighbourhood Chips, and /listings FilterRail all use
 * listingsHref() so URLs are always consistent.
 */

export interface ListingQueryDto {
  /** "buy" | "rent" */
  type?: string;
  /** Free-text area / neighbourhood — also accepts the hero's ?q= param */
  area?: string;
  /** Minimum bedrooms (0 = studio) */
  beds?: number;
  /** Minimum price ETB */
  min?: number;
  /** Maximum price ETB */
  max?: number;
  /** Property type: Apartment | Villa | Studio | Office | Land */
  ptype?: string;
  /** Sort: recommended | newest | price_asc | price_desc | price_sqm */
  sort?: string;
  /** 1-based page index */
  page?: number;
  /** "grid" | "map" */
  view?: string;
}

/**
 * Build a /listings URL from a partial query DTO.
 * Omits default / falsy values so the URL stays clean.
 */
export function listingsHref(q: Partial<ListingQueryDto> = {}): string {
  const p = new URLSearchParams();
  if (q.type)              p.set('type',  q.type);
  // area maps 1:1; also accepts incoming ?q= from the hero (handled server-side)
  if (q.area?.trim())      p.set('area',  q.area.trim());
  if (q.beds  !== undefined) p.set('beds', String(q.beds));
  if (q.min   !== undefined) p.set('min',  String(q.min));
  if (q.max   !== undefined) p.set('max',  String(q.max));
  if (q.ptype)             p.set('ptype', q.ptype);
  if (q.sort && q.sort !== 'recommended') p.set('sort', q.sort);
  if (q.page && q.page > 1) p.set('page', String(q.page));
  if (q.view && q.view !== 'grid')        p.set('view', q.view);
  const qs = p.toString();
  return qs ? `/listings?${qs}` : '/listings';
}
