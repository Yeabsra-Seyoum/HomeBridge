import { demoListings } from '@/features/listings/api/demo-listings';

import type { ContractSummary } from '../types/contract';

function demoListing(listingId: string) {
  const listing = demoListings.find((item) => item.id === listingId);
  if (!listing) throw new Error(`Unknown demo listing: ${listingId}`);

  return {
    listing: {
      id: listing.id,
      title: listing.title,
      address: listing.address,
      imageUrl: listing.images[0],
    },
    companyName: listing.companyName,
  };
}

// Demo data until the contracts API is connected. Field names follow the
// backend Contract model, so the API response can replace this directly.
const demoContracts: ContractSummary[] = [
  {
    id: '5521',
    type: 'PURCHASE',
    state: 'AWAITING_SIGNATURES',
    agreedPrice: 14200000,
    currency: 'ETB',
    createdAt: '2026-12-04T09:10:00+03:00',
    updatedAt: '2026-12-05T08:30:00+03:00',
    ...demoListing('demo-bole-3bed'),
    agentName: 'Dawit Bekele',
    buyerHasSigned: false,
    latestPayment: null,
  },
  {
    id: '5498',
    type: 'PURCHASE',
    state: 'SIGNED',
    agreedPrice: 9800000,
    currency: 'ETB',
    createdAt: '2026-11-28T14:00:00+03:00',
    updatedAt: '2026-12-03T16:45:00+03:00',
    ...demoListing('demo-sarbet-studio'),
    agentName: 'Hana Tadesse',
    buyerHasSigned: true,
    latestPayment: null,
  },
  {
    id: '5463',
    type: 'RESERVATION',
    state: 'SIGNED',
    agreedPrice: 12400000,
    currency: 'ETB',
    createdAt: '2026-11-25T10:20:00+03:00',
    updatedAt: '2026-12-02T11:05:00+03:00',
    ...demoListing('demo-cmc-2bed'),
    agentName: 'Samuel Haile',
    buyerHasSigned: true,
    latestPayment: { amount: 1240000, status: 'FAILED' },
  },
  {
    id: '5410',
    type: 'PURCHASE',
    state: 'SIGNED',
    agreedPrice: 4350000,
    currency: 'ETB',
    createdAt: '2026-11-20T09:00:00+03:00',
    updatedAt: '2026-11-28T15:30:00+03:00',
    ...demoListing('demo-kazanchis-studio'),
    agentName: 'Meron Alemu',
    buyerHasSigned: true,
    latestPayment: { amount: 435000, status: 'PAID' },
  },
  {
    id: '5377',
    type: 'PURCHASE',
    state: 'DRAFT',
    agreedPrice: 22800000,
    currency: 'ETB',
    createdAt: '2026-11-27T13:15:00+03:00',
    updatedAt: '2026-11-27T13:15:00+03:00',
    ...demoListing('demo-ayat-villa'),
    agentName: 'Yonas Girma',
    buyerHasSigned: false,
    latestPayment: null,
  },
  {
    id: '5302',
    type: 'PURCHASE',
    state: 'SIGNED',
    agreedPrice: 7590000,
    currency: 'ETB',
    createdAt: '2026-11-10T10:00:00+03:00',
    updatedAt: '2026-11-20T17:00:00+03:00',
    ...demoListing('demo-summit-3bed'),
    agentName: 'Bereket Kassa',
    buyerHasSigned: true,
    latestPayment: { amount: 759000, status: 'VERIFIED' },
  },
];

// Replace with a fetch to `${process.env.NEXT_PUBLIC_API_URL}/contracts`
// once the endpoint returns real data.
export async function getMyContracts(): Promise<ContractSummary[]> {
  return demoContracts;
}
