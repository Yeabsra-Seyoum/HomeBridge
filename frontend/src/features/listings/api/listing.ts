// Single-listing detail fetch backed by GET /listings/:id, plus the similar
// listings row under the listing detail page. Falls back to demo data when
// the backend cannot be reached so the public site still renders.
import type { BackendListing, BackendPaginated } from '@/types/backend';
import { serverGet } from '@/lib/server/api';
import { demoListings } from './demo-listings';
import { toCardData, toDetail } from './mappers';
import type { ListingCardData, ListingDetail } from '../types/listing';

const PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&q=80&auto=format&fit=crop';

const unsplashPhoto = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=1200&q=80&auto=format&fit=crop`;

/** Demo-only enrichment kept for the offline fallback path. */
function demoDetail(card: ListingCardData): ListingDetail {
  const extraPhotos = [
    unsplashPhoto('1484154218962-a197022b5858'),
    unsplashPhoto('1560448204-e02f11c3d0e2'),
    unsplashPhoto('1522708323590-d24dbb6b0267'),
    unsplashPhoto('1574362848149-11496d93a7c7'),
  ];
  return {
    ...card,
    images: [
      ...(card.images.length > 0
        ? card.images
        : [unsplashPhoto('1545324418-cc1a3fa10c00')]),
      ...extraPhotos,
    ].slice(0, 5),
    description:
      `This beautifully finished ${card.propertyType.toLowerCase()} sits in one of Addis Ababa's ` +
      `most sought-after neighbourhoods, ${card.address}. ` +
      `The property features ${card.bedrooms} generously sized bedroom${card.bedrooms !== 1 ? 's' : ''}, ` +
      `${card.bathrooms} bathroom${card.bathrooms !== 1 ? 's' : ''}, and ${card.squareMeters} m² of ` +
      `living space. It is managed by ${card.companyName} and comes with ${card.paymentTerms ?? 'flexible payment terms'}.`,
    features: [
      'Underground parking',
      '24/7 security',
      'Backup generator',
      'Elevator',
      'Rooftop terrace',
      'Gym',
      'Central water supply',
    ].slice(0, 6),
    floor: card.bedrooms > 2 ? 5 : 2,
    type: 'buy',
    lat: 9.005401,
    lng: 38.763611,
    agentName: 'HomeBridge agent',
    agentPhone: '',
  };
}

/** Fetch a single listing by ID. Returns null if not found. */
export async function getListingById(
  id: string,
): Promise<ListingDetail | null> {
  const listing = await serverGet<BackendListing>(`listings/${id}`);
  if (listing) return toDetail(listing);
  const card = demoListings.find((l) => l.id === id);
  return card ? demoDetail(card) : null;
}

/** Fetch up to `count` similar listings (same property type, excluding self). */
export async function getSimilarListings(
  id: string,
  count = 3,
): Promise<ListingCardData[]> {
  const listing = await serverGet<BackendListing>(`listings/${id}`);
  if (listing) {
    const page = await serverGet<BackendPaginated<BackendListing>>('listings', {
      page: 1,
      limit: 12,
      propertyType: listing.propertyType,
      sortBy: 'createdAt',
      sortOrder: 'DESC',
    });
    const cards = (page?.items ?? [])
      .filter((item) => item.id !== id)
      .map(toCardData);
    if (cards.length > 0) return cards.slice(0, count);
    return (await import('./featured-listings').then((m) => m.getFeaturedListings()))
      .filter((card) => card.id !== id)
      .slice(0, count);
  }
  const card = demoListings.find((l) => l.id === id);
  if (!card) return [];
  return demoListings
    .filter(
      (l) =>
        l.id !== id &&
        (l.address === card.address || l.propertyType === card.propertyType),
    )
    .slice(0, count);
}
