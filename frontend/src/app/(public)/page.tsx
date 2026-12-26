import { getListingStats } from '@/features/home/api/listing-stats';
import AreaTiles from '@/features/home/components/AreaTiles';
import CtaBand from '@/features/home/components/CtaBand';
import FadeUp from '@/features/home/components/FadeUp';
import Hero from '@/features/home/components/Hero';
import HowItWorks from '@/features/home/components/HowItWorks';
import { getFeaturedListings } from '@/features/listings/api/featured-listings';
import FeaturedListings from '@/features/listings/components/FeaturedListings';

// The root layout already wraps every page in <main>, so this page uses a
// fragment instead of a second <main>.
export default async function HomePage() {
  const [listings, stats] = await Promise.all([
    getFeaturedListings(),
    getListingStats(),
  ]);

  return (
    <>
      <Hero stats={stats} />
      <FeaturedListings listings={listings} />
      <FadeUp>
        <HowItWorks />
      </FadeUp>
      <FadeUp>
        <AreaTiles areas={stats?.popularAreas ?? []} />
      </FadeUp>
      <FadeUp>
        <CtaBand />
      </FadeUp>
    </>
  );
}
