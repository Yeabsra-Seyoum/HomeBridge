/**
 * ListingQueryDto — mirrors the backend query params 1:1.
 * Every field is optional; unset means "no filter".
 */
export interface ListingQueryDto {
  /** "buy" | "rent" */
  type?: string;
  /** Free-text area / neighbourhood search */
  area?: string;
  /** Minimum bedrooms (0 = studio) */
  beds?: number;
  /** Minimum price in ETB */
  min?: number;
  /** Maximum price in ETB */
  max?: number;
  /** A PROPERTY_TYPES value, e.g. "APARTMENT" */
  ptype?: string;
  /** Minimum size in m² */
  smin?: number;
  /** Maximum size in m² */
  smax?: number;
  /** A FINISHING_LEVELS value, e.g. "FULLY_FINISHED" */
  finish?: string;
  /** Must-have amenities, comma-separated */
  must?: string;
  /** Sort: "recommended" | "newest" | "price_asc" | "price_desc" | "price_sqm" */
  sort?: string;
  /** 1-based page index */
  page?: number;
  /** "grid" | "map" */
  view?: string;
}

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'newest',      label: 'Newest' },
  { value: 'price_asc',   label: 'Price: low to high' },
  { value: 'price_desc',  label: 'Price: high to low' },
  { value: 'price_sqm',   label: 'Price per m²: low to high' },
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number]['value'];
