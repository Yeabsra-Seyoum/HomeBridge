import HeroSection from '@/features/home/components/HeroSection';
import ValuePropsSection from '@/features/home/components/ValuePropsSection';
import FeaturedListings, {
  type Listing,
} from '@/features/home/components/FeaturedListings';
import RoleBenefitsSection from '@/features/home/components/RoleBenefitsSection';

// ─── Data ─────────────────────────────────────────────────────────────────────
// Stub — replace with a real API/DB call when the listings endpoint is ready.
// Kept here (not in the feature component) so the page owns its data fetching
// and FeaturedListings stays a pure presentational component.

function getFeaturedListings(): Listing[] {
  return [
    {
      id: 'bole-1',
      title: 'Modern 3-Bed Apartment in Bole Medhanialem',
      neighborhood: 'Bole, Addis Ababa',
      price: 'ETB 18,500,000',
      priceLabel: 'for sale',
      beds: 3,
      baths: 2,
      sqm: 148,
      imageUrl:
        'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=75',
      type: 'buy',
    },
    {
      id: 'airport-1',
      title: 'Luxury Villa in Old Airport',
      neighborhood: 'Old Airport, Addis Ababa',
      price: 'ETB 42,000,000',
      priceLabel: 'for sale',
      beds: 5,
      baths: 4,
      sqm: 310,
      imageUrl:
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=75',
      type: 'buy',
    },
    {
      id: 'cmc-1',
      title: 'Contemporary Duplex in CMC Michael',
      neighborhood: 'CMC, Addis Ababa',
      price: 'ETB 85,000',
      priceLabel: '/ mo',
      beds: 4,
      baths: 3,
      sqm: 220,
      imageUrl:
        'https://images.unsplash.com/photo-1576941089067-2de3c901e126?auto=format&fit=crop&w=800&q=75',
      type: 'rent',
    },
    {
      id: 'kazanchis-1',
      title: 'Executive Penthouse in Kazanchis',
      neighborhood: 'Kazanchis, Addis Ababa',
      price: 'ETB 28,000,000',
      priceLabel: 'for sale',
      beds: 4,
      baths: 3,
      sqm: 260,
      imageUrl:
        'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=800&q=75',
      type: 'buy',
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
