import { getFeaturedListings } from '@/features/listings/api/featured-listings';
import FeaturedListings from '@/features/listings/components/FeaturedListings';

export default async function HomePage() {
  const listings = await getFeaturedListings();

  return (
    <main>
      {/* Hero section goes here, above the listings. */}
      <FeaturedListings listings={listings} />
    </main>
  );
}
