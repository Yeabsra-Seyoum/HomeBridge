/**
 * listing.ts — single-listing detail fetch.
 *
 * Replace the demoListings lookup with a real fetch() once the
 * backend GET /listings/:id endpoint is live.
 */

import type { ListingCardData } from '../types/listing';
import { demoListings } from './demo-listings';

/** Extended detail data for the /listings/[id] page. */
export interface ListingDetail extends ListingCardData {
  description: string;
  features: string[];
  floor?: number;
  type: 'buy' | 'rent';
  /** Additional photos (all Unsplash URLs for demo). */
  images: string[];
  /** Approximate lat/lng for the privacy circle map. */
  lat: number;
  lng: number;
  agentName: string;
  agentPhone: string;
  agentAvatarUrl?: string;
}

function unsplashPhoto(id: string) {
  return `https://images.unsplash.com/photo-${id}?w=1200&q=80&auto=format&fit=crop`;
}

/** Map base card data to a richer detail object (demo only). */
function toDetail(card: ListingCardData): ListingDetail {
  const extraPhotos = [
    unsplashPhoto('1484154218962-a197022b5858'),
    unsplashPhoto('1560448204-e02f11c3d0e2'),
    unsplashPhoto('1522708323590-d24dbb6b0267'),
    unsplashPhoto('1574362848149-11496d93a7c7'),
  ];

  return {
    ...card,
    images: [
      ...(card.images.length > 0 ? card.images : [unsplashPhoto('1545324418-cc1a3fa10c00')]),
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
    ].slice(0, 4 + Math.floor(Math.random() * 3)),
    floor: card.bedrooms > 2 ? 5 : 2,
    type: 'buy',
    lat: 9.005401 + (Math.random() - 0.5) * 0.08,
    lng: 38.763611 + (Math.random() - 0.5) * 0.08,
    agentName: 'Biruk Alemu',
    agentPhone: '+251 911 234 567',
  };
}

/** Fetch a single listing by ID. Returns null if not found. */
export async function getListingById(
  id: string,
): Promise<ListingDetail | null> {
  // Replace with: const res = await fetch(`${API_URL}/listings/${id}`)
  const card = demoListings.find((l) => l.id === id);
  if (!card) return null;
  return toDetail(card);
}

/** Fetch up to `count` similar listings (same neighbourhood or type, excluding self). */
export async function getSimilarListings(
  id: string,
  count = 3,
): Promise<ListingCardData[]> {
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
