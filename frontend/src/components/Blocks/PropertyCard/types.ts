import type { ReactNode } from 'react';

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
  pricePerSqm?: string;
  companyName?: string;
  paymentTerms?: string;
}

// Pass this to make Compare a toggle button instead of a link to /compare.
export interface PropertyCardCompare {
  added: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

export interface PropertyCardProps {
  listing: Listing;
  compare?: PropertyCardCompare;
  favorite?: { saved: boolean; onToggle: () => void };
  onViewDetails?: () => void;
  // Replaces the "For Sale" / "For Rent" tag in the top right corner.
  badge?: ReactNode;
  onImageError?: () => void;
  // Extra content shown above the buttons.
  children?: ReactNode;
}
