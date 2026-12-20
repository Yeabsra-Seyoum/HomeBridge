import type { ListingCardData } from '../types/listing';

// Free photos from Unsplash (unsplash.com/license), used only for this demo.
function unsplashPhoto(id: string) {
  return `https://images.unsplash.com/photo-${id}?w=800&q=70&auto=format&fit=crop`;
}

function demoGallery(...ids: string[]) {
  return ids.map(unsplashPhoto);
}

/**
 * Canonical mock dataset shared by the homepage FeaturedListings section,
 * the Browse (/listings) page, and the Listing Detail (/listings/[id]) page.
 *
 * All entries represent APPROVED public listings. Never include PENDING_REVIEW,
 * REJECTED, or DRAFT entries here.
 *
 * To swap in the live database, replace the callers of this array
 * (listings.ts → getListingsPage, listing.ts → getListingById) with real
 * fetch() calls. No other file needs to change.
 *
 * Covers: Bole, CMC, Old Airport, Kazanchis, Sarbet, Ayat, Summit, Lebu,
 *         Piassa, Gerji — all Addis Ababa neighbourhoods.
 * Property types: Apartment, Villa, Studio, Condominium, Penthouse.
 * Price range: ETB 2.8M – ETB 32M (buy); ETB 28,000 – ETB 95,000 / month (rent).
 */
export const demoListings: ListingCardData[] = [
  // ── Bole ──────────────────────────────────────────────────────────────────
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
    images: demoGallery(
      '1545324418-cc1a3fa10c00',
      '1600210492486-724fe5c67fb0',
      '1600607687939-ce8a6c25118c',
    ),
    companyName: 'Addis Homes',
    paymentTerms: '30% down, 24 months',
  },
  {
    id: 'demo-bole-2bed',
    title: '2-bedroom apartment',
    price: 7100000,
    currency: 'ETB',
    propertyType: 'Apartment',
    bedrooms: 2,
    bathrooms: 2,
    squareMeters: 104,
    address: 'Bole',
    city: 'Addis Ababa',
    images: demoGallery(
      '1493809842364-78817add7ffb',
      '1600607687920-4e2a09cf159d',
      '1600566753190-17f0baa2a6c3',
    ),
    companyName: 'Sheger Developers',
    paymentTerms: '25% down, 36 months',
  },
  {
    id: 'demo-bole-penthouse',
    title: 'Luxury penthouse',
    price: 32000000,
    currency: 'ETB',
    propertyType: 'Penthouse',
    bedrooms: 4,
    bathrooms: 4,
    squareMeters: 310,
    address: 'Bole',
    city: 'Addis Ababa',
    images: demoGallery(
      '1600607687920-4e2a09cf159d',
      '1600210492486-724fe5c67fb0',
      '1600566753086-00f18fb6b3ea',
    ),
    companyName: 'Addis Homes',
    paymentTerms: '50% down, 12 months',
  },

  // ── CMC ───────────────────────────────────────────────────────────────────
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
    images: demoGallery(
      '1502672260266-1c1ef2d93688',
      '1600566753086-00f18fb6b3ea',
      '1600573472550-8090b5e0745e',
    ),
    companyName: 'Sheger Developers',
    paymentTerms: 'Full payment',
  },
  {
    id: 'demo-cmc-villa',
    title: '5-bedroom villa',
    price: 24000000,
    currency: 'ETB',
    propertyType: 'Villa',
    bedrooms: 5,
    bathrooms: 4,
    squareMeters: 340,
    address: 'CMC',
    city: 'Addis Ababa',
    images: demoGallery(
      '1580587771525-78b9dba3b914',
      '1600585154340-be6161a56a0c',
      '1600607687939-ce8a6c25118c',
    ),
    companyName: 'Entoto Real Estate',
    paymentTerms: '40% down, 24 months',
  },
  {
    id: 'demo-cmc-condo',
    title: '3-bedroom condominium',
    price: 6400000,
    currency: 'ETB',
    propertyType: 'Condominium',
    bedrooms: 3,
    bathrooms: 2,
    squareMeters: 128,
    address: 'CMC',
    city: 'Addis Ababa',
    images: demoGallery(
      '1574362848149-11496d93a7c7',
      '1600573472550-8090b5e0745e',
      '1502672260266-1c1ef2d93688',
    ),
    companyName: 'Sheger Developers',
    paymentTerms: '20% down, 48 months',
  },

  // ── Old Airport ───────────────────────────────────────────────────────────
  {
    id: 'demo-old-airport-3bed',
    title: '3-bedroom apartment',
    price: 10400000,
    currency: 'ETB',
    propertyType: 'Apartment',
    bedrooms: 3,
    bathrooms: 3,
    squareMeters: 168,
    address: 'Old Airport',
    city: 'Addis Ababa',
    images: demoGallery(
      '1560448204-e02f11c3d0e2',
      '1600210492486-724fe5c67fb0',
      '1600573472550-8090b5e0745e',
    ),
    companyName: 'Addis Homes',
    paymentTerms: '30% down, 24 months',
  },
  {
    id: 'demo-old-airport-villa',
    title: '4-bedroom villa',
    price: 19500000,
    currency: 'ETB',
    propertyType: 'Villa',
    bedrooms: 4,
    bathrooms: 3,
    squareMeters: 275,
    address: 'Old Airport',
    city: 'Addis Ababa',
    images: demoGallery(
      '1600585154340-be6161a56a0c',
      '1580587771525-78b9dba3b914',
      '1600607687939-ce8a6c25118c',
    ),
    companyName: 'Entoto Real Estate',
    paymentTerms: '40% down, 18 months',
  },

  // ── Kazanchis ─────────────────────────────────────────────────────────────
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
    images: demoGallery(
      '1522708323590-d24dbb6b0267',
      '1600210492486-724fe5c67fb0',
      '1600566753086-00f18fb6b3ea',
    ),
    companyName: 'Addis Homes',
    paymentTerms: 'Full payment',
  },
  {
    id: 'demo-kazanchis-2bed',
    title: '2-bedroom apartment',
    price: 5200000,
    currency: 'ETB',
    propertyType: 'Apartment',
    bedrooms: 2,
    bathrooms: 1,
    squareMeters: 88,
    address: 'Kazanchis',
    city: 'Addis Ababa',
    images: demoGallery(
      '1493809842364-78817add7ffb',
      '1600566753190-17f0baa2a6c3',
      '1600573472550-8090b5e0745e',
    ),
    companyName: 'Sheger Developers',
    paymentTerms: '30% down, 24 months',
  },

  // ── Sarbet ────────────────────────────────────────────────────────────────
  {
    id: 'demo-sarbet-studio',
    title: 'Studio apartment',
    price: 3900000,
    currency: 'ETB',
    propertyType: 'Studio',
    bedrooms: 0,
    bathrooms: 1,
    squareMeters: 58,
    address: 'Sarbet',
    city: 'Addis Ababa',
    images: demoGallery(
      '1484154218962-a197022b5858',
      '1600566753086-00f18fb6b3ea',
      '1600566753190-17f0baa2a6c3',
    ),
    companyName: 'Sheger Developers',
    paymentTerms: 'Full payment',
  },
  {
    id: 'demo-sarbet-condo',
    title: '3-bedroom condominium',
    price: 7800000,
    currency: 'ETB',
    propertyType: 'Condominium',
    bedrooms: 3,
    bathrooms: 2,
    squareMeters: 138,
    address: 'Sarbet',
    city: 'Addis Ababa',
    images: demoGallery(
      '1574362848149-11496d93a7c7',
      '1600607687939-ce8a6c25118c',
      '1484154218962-a197022b5858',
    ),
    companyName: 'Entoto Real Estate',
    paymentTerms: '25% down, 36 months',
  },

  // ── Ayat ──────────────────────────────────────────────────────────────────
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
    images: demoGallery(
      '1600585154340-be6161a56a0c',
      '1600607687920-4e2a09cf159d',
      '1600566753190-17f0baa2a6c3',
    ),
    companyName: 'Entoto Real Estate',
    paymentTerms: '50% down, 18 months',
  },
  {
    id: 'demo-ayat-2bed',
    title: '2-bedroom apartment',
    price: 4600000,
    currency: 'ETB',
    propertyType: 'Apartment',
    bedrooms: 2,
    bathrooms: 1,
    squareMeters: 92,
    address: 'Ayat',
    city: 'Addis Ababa',
    images: demoGallery(
      '1502672260266-1c1ef2d93688',
      '1600573472550-8090b5e0745e',
      '1600210492486-724fe5c67fb0',
    ),
    companyName: 'Addis Homes',
    paymentTerms: 'Full payment',
  },

  // ── Summit ────────────────────────────────────────────────────────────────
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
    images: demoGallery(
      '1574362848149-11496d93a7c7',
      '1600607687939-ce8a6c25118c',
      '1600573472550-8090b5e0745e',
    ),
    companyName: 'Sheger Developers',
    paymentTerms: '40% down, 12 months',
  },

  // ── Lebu ──────────────────────────────────────────────────────────────────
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
    images: demoGallery(
      '1600607687939-ce8a6c25118c',
      '1600210492486-724fe5c67fb0',
      '1600566753190-17f0baa2a6c3',
    ),
    companyName: 'Entoto Real Estate',
    paymentTerms: '30% down, 24 months',
  },

  // ── Piassa ────────────────────────────────────────────────────────────────
  {
    id: 'demo-piassa-studio',
    title: 'Studio apartment',
    price: 2800000,
    currency: 'ETB',
    propertyType: 'Studio',
    bedrooms: 0,
    bathrooms: 1,
    squareMeters: 44,
    address: 'Piassa',
    city: 'Addis Ababa',
    images: demoGallery(
      '1522708323590-d24dbb6b0267',
      '1484154218962-a197022b5858',
      '1600566753086-00f18fb6b3ea',
    ),
    companyName: 'Addis Homes',
    paymentTerms: 'Full payment',
  },
  {
    id: 'demo-piassa-condo',
    title: '2-bedroom condominium',
    price: 5500000,
    currency: 'ETB',
    propertyType: 'Condominium',
    bedrooms: 2,
    bathrooms: 2,
    squareMeters: 96,
    address: 'Piassa',
    city: 'Addis Ababa',
    images: demoGallery(
      '1493809842364-78817add7ffb',
      '1600573472550-8090b5e0745e',
      '1574362848149-11496d93a7c7',
    ),
    companyName: 'Sheger Developers',
    paymentTerms: '20% down, 36 months',
  },

  // ── Gerji ─────────────────────────────────────────────────────────────────
  {
    id: 'demo-gerji-3bed',
    title: '3-bedroom apartment',
    price: 8100000,
    currency: 'ETB',
    propertyType: 'Apartment',
    bedrooms: 3,
    bathrooms: 2,
    squareMeters: 140,
    address: 'Gerji',
    city: 'Addis Ababa',
    images: demoGallery(
      '1560448204-e02f11c3d0e2',
      '1600566753190-17f0baa2a6c3',
      '1600607687920-4e2a09cf159d',
    ),
    companyName: 'Entoto Real Estate',
    paymentTerms: '30% down, 24 months',
  },
  {
    id: 'demo-gerji-villa',
    title: '5-bedroom villa',
    price: 21000000,
    currency: 'ETB',
    propertyType: 'Villa',
    bedrooms: 5,
    bathrooms: 4,
    squareMeters: 290,
    address: 'Gerji',
    city: 'Addis Ababa',
    images: demoGallery(
      '1580587771525-78b9dba3b914',
      '1600607687939-ce8a6c25118c',
      '1600566753086-00f18fb6b3ea',
    ),
    companyName: 'Addis Homes',
    paymentTerms: '40% down, 24 months',
  },
];
