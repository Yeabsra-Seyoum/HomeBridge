export interface Listing {
  id: string;
  title: string;
  neighborhood: string;
  price: string;
  priceLabel: string;
  beds: number;
  baths: number;
  sqm: number;
  imageUrl?: string;
  type: 'buy' | 'rent';
  verified?: boolean;
}

export interface PropertyCardProps {
  listing: Listing;
}