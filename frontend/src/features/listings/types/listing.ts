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
  companyName: string;
  paymentTerms?: string;
};
