/**
 * HomeBridge public homepage.
 *
 * Server component — no 'use client' needed. The root layout already wraps
 * every page in <main>, so this page uses a React fragment (no duplicate <main>).
 *
 * Section order:
 *   1. HeroSection      — full-bleed hero with search bar (feature/home-page)
 *   2. ValuePropsSection — why HomeBridge 3-column cards (feature/home-page)
 *   3. FeaturedListings  — recent verified listings, data from listings API (develop)
 *   4. RoleBenefitsSection — buyer / seller CTA cards (feature/home-page)
 */

import HeroSection from '@/features/home/components/HeroSection';
import ValuePropsSection from '@/features/home/components/ValuePropsSection';
import RoleBenefitsSection from '@/features/home/components/RoleBenefitsSection';

// Use develop's canonical data source and FeaturedListings component,
// which renders via ListingCard → PropertyCard with the full ListingCardData type.
import { getFeaturedListings } from '@/features/listings/api/featured-listings';
import FeaturedListings from '@/features/listings/components/FeaturedListings';

export default async function HomePage() {
  const listings = await getFeaturedListings();

  return (
    <>
      <HeroSection />
      <ValuePropsSection />
      <FeaturedListings listings={listings} />
      <RoleBenefitsSection />
    </>
  );
}
