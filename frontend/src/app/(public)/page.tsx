/**
 * HomeBridge public homepage.
 *
 * Server component — no 'use client' needed.  layout.tsx already wraps
 * everything in <main>, so we use a React fragment here (no duplicate <main>).
 *
 * Data: getFeaturedListings() is an async stub that returns demo listings; swap
 * it for a real API call when the endpoint is ready without touching this file.
 */

import HeroSection from '@/features/home/components/HeroSection';
import ValuePropsSection from '@/features/home/components/ValuePropsSection';
import FeaturedListings from '@/features/home/components/FeaturedListings';
import RoleBenefitsSection from '@/features/home/components/RoleBenefitsSection';
import type { PropertyCardListing } from '@/components/Blocks/PropertyCard';

// ─── Featured listings data ───────────────────────────────────────────────────
// Stub — replace with fetch(`${process.env.NEXT_PUBLIC_API_URL}/listings?featured=true`)
// when the backend is ready.  Prices in ETB, priceLabel for rent listings.

function getFeaturedListings(): PropertyCardListing[] {
  return [
    {
      id: 'demo-bole-3bed',
      title: '3-bedroom apartment in Bole Medhanialem',
      neighborhood: 'Bole, Addis Ababa',
      price: 'ETB 9,200,000',
      beds: 3,
      baths: 2,
      sqm: 145,
      imageUrl:
        'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=70&auto=format&fit=crop',
      type: 'buy',
      verified: true,
    },
    {
      id: 'demo-ayat-villa',
      title: '4-bedroom villa in Ayat',
      neighborhood: 'Ayat, Addis Ababa',
      price: 'ETB 18,500,000',
      beds: 4,
      baths: 3,
      sqm: 260,
      imageUrl:
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=70&auto=format&fit=crop',
      type: 'buy',
      verified: true,
    },
    {
      id: 'demo-cmc-2bed',
      title: '2-bedroom apartment in CMC',
      neighborhood: 'CMC, Addis Ababa',
      price: 'ETB 52,000',
      priceLabel: '/ month',
      beds: 2,
      baths: 1,
      sqm: 98,
      imageUrl:
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=70&auto=format&fit=crop',
      type: 'rent',
      verified: true,
    },
    {
      id: 'demo-kazanchis-studio',
      title: 'Studio apartment in Kazanchis',
      neighborhood: 'Kazanchis, Addis Ababa',
      price: 'ETB 3,250,000',
      beds: 0,
      baths: 1,
      sqm: 52,
      imageUrl:
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=70&auto=format&fit=crop',
      type: 'buy',
      verified: true,
    },
  ];
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  const listings = getFeaturedListings();

  return (
    <>
      <HeroSection />
      <ValuePropsSection />
      <FeaturedListings listings={listings} />
      <RoleBenefitsSection />
    </>
  );
}
