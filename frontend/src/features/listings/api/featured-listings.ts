import type { ListingCardData } from '../types/listing';

// Demo data until the listings API is connected. Replace with a fetch to
// `${process.env.NEXT_PUBLIC_API_URL}/listings` once the endpoint is ready.
// Free photos from Unsplash (unsplash.com/license), used only for this demo.
function unsplashPhoto(id: string) {
  return `https://images.unsplash.com/photo-${id}?w=800&q=70&auto=format&fit=crop`;
}

const demoListings: ListingCardData[] = [
  {
    id: 'demo-bole-3bed',
    title: '3-bedroom apartment',
    price: 9200000,
    currency: 'ETB',
    propertyType: 'Apartment',
    bedrooms: 3,
    bathrooms: 2,
    squareMeters: 145,
    address: 'Bole',
    city: 'Addis Ababa',
    images: [unsplashPhoto('1545324418-cc1a3fa10c00')],
    companyName: 'Addis Homes',
    paymentTerms: '30% down, 24 months',
  },
  {
    id: 'demo-cmc-2bed',
    title: '2-bedroom apartment',
    price: 5880000,
    currency: 'ETB',
    propertyType: 'Apartment',
    bedrooms: 2,
    bathrooms: 1,
    squareMeters: 98,
    address: 'CMC',
    city: 'Addis Ababa',
    images: [unsplashPhoto('1502672260266-1c1ef2d93688')],
    companyName: 'Sheger Developers',
    paymentTerms: 'Full payment',
  },
  {
    id: 'demo-ayat-villa',
    title: '4-bedroom villa',
    price: 18500000,
    currency: 'ETB',
    propertyType: 'Villa',
    bedrooms: 4,
    bathrooms: 3,
    squareMeters: 260,
    address: 'Ayat',
    city: 'Addis Ababa',
    images: [unsplashPhoto('1600585154340-be6161a56a0c')],
    companyName: 'Entoto Real Estate',
    paymentTerms: '50% down, 18 months',
  },
  {
    id: 'demo-kazanchis-studio',
    title: 'Studio apartment',
    price: 3250000,
    currency: 'ETB',
    propertyType: 'Studio',
    bedrooms: 0,
    bathrooms: 1,
    squareMeters: 52,
    address: 'Kazanchis',
    city: 'Addis Ababa',
    images: [unsplashPhoto('1522708323590-d24dbb6b0267')],
    companyName: 'Addis Homes',
    paymentTerms: 'Full payment',
  },
  {
    id: 'demo-summit-3bed',
    title: '3-bedroom apartment',
    price: 7590000,
    currency: 'ETB',
    propertyType: 'Apartment',
    bedrooms: 3,
    bathrooms: 2,
    squareMeters: 132,
    address: 'Summit',
    city: 'Addis Ababa',
    images: [unsplashPhoto('1574362848149-11496d93a7c7')],
    companyName: 'Sheger Developers',
    paymentTerms: '40% down, 12 months',
  },
  {
    id: 'demo-lebu-2bed',
    title: '2-bedroom apartment',
    price: 6050000,
    currency: 'ETB',
    propertyType: 'Apartment',
    bedrooms: 2,
    bathrooms: 2,
    squareMeters: 110,
    address: 'Lebu',
    city: 'Addis Ababa',
    // No photo on purpose: shows the card fallback for listings without images.
    images: [],
    companyName: 'Entoto Real Estate',
    paymentTerms: '30% down, 24 months',
  },
];

export async function getFeaturedListings(): Promise<ListingCardData[]> {
  return demoListings;
}
