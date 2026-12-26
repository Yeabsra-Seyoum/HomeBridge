// Mirrors the backend Listing entity (backend/src/modules/listings/entities).
export type Listing = {
  id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  propertyType: string;
  bedrooms: number;
  bathrooms: number;
  squareMeters: number;
  address: string;
  city: string;
  country: string;
  images: string[];
  features: string[];
  agentId: string;
  companyId?: string;
};
export type ListingCardData = Pick<
  Listing,
  | 'id'
  | 'title'
  | 'price'
  | 'currency'
  | 'propertyType'
  | 'bedrooms'
  | 'bathrooms'
  | 'squareMeters'
  | 'address'
  | 'city'
  | 'images'
> & {
  /** Area such as Bole; `address` is the street or landmark. */
  subCity: string;
  companyName: string;
  paymentTerms?: string;
  // Price divided by size, as the backend computes it (FR-021).
  pricePerSqm: number;
  finishingLevel: string;
};
// Extended detail data for the /listings/[id] page.
export type ListingDetail = ListingCardData & {
  description: string;
  agentId?: string;
  agentName: string;
  agentPhone: string;
};
