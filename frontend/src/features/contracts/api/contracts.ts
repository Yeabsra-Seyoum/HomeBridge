import { demoListings } from '@/features/listings/api/demo-listings';

import { settleDemoPayments } from '@/features/payments/api/payments';
import { formatMoney } from '@/lib/format';

import type {
  ContractDetail,
  ContractSignature,
  ContractSummary,
} from '../types/contract';
import { depositFor } from '../utils/deposit';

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
const initialDemoContracts: ContractSummary[] = [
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
    latestPayment: { id: 'pay_5463', amount: 1240000, status: 'FAILED' },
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
    latestPayment: { id: 'pay_5410', amount: 435000, status: 'PAID' },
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
    latestPayment: { id: 'pay_5302', amount: 759000, status: 'VERIFIED' },
  },
];

// The demo data lives in the server's memory, so signing and paying carry
// over between pages until the dev server restarts. It is kept on globalThis
// so hot reloads do not reset it.
const demoStore = globalThis as typeof globalThis & {
  homebridgeDemoContracts?: ContractSummary[];
};
const demoContracts = (demoStore.homebridgeDemoContracts ??=
  initialDemoContracts);

// Used by the demo signing and payment actions to update a contract.
export function findDemoContract(id: string) {
  return demoContracts.find((item) => item.id === id);
}

// Replace with a fetch to `${process.env.NEXT_PUBLIC_API_URL}/contracts`
// once the endpoint returns real data.
export async function getMyContracts(): Promise<ContractSummary[]> {
  settleDemoPayments();
  return demoContracts.map((contract) => ({ ...contract }));
}

const DEMO_BUYER_NAME = 'Selam Tesfaye';

function demoTerms(contract: ContractSummary) {
  const price = contract.agreedPrice;
  const deposit = depositFor(price);
  const { title, address } = contract.listing;

  return [
    `Parties. This agreement is made between ${DEMO_BUYER_NAME} (the buyer) and ${contract.companyName ?? 'the seller'}, represented by agent ${contract.agentName}.`,
    `Property. ${title} in ${address}, Addis Ababa, as listed on HomeBridge.`,
    `Price. The agreed price is ${formatMoney(price, contract.currency)}. A deposit of ${formatMoney(deposit, contract.currency)} is paid through HomeBridge within 5 days of both sides signing.`,
    `Balance. The remaining ${formatMoney(price - deposit, contract.currency)} is paid as agreed between the buyer and the seller.`,
    'Handover. The keys are handed over within 30 days of full payment.',
  ].join('\n\n');
}

function demoSignatures(contract: ContractSummary): ContractSignature[] {
  const agentSigned = contract.state !== 'DRAFT';
  const buyerSigned = contract.state === 'SIGNED' || contract.buyerHasSigned;

  return [
    {
      role: 'AGENT',
      signerName: contract.agentName,
      signedAt: agentSigned ? contract.createdAt : null,
    },
    {
      role: 'BUYER',
      signerName: DEMO_BUYER_NAME,
      signedAt: buyerSigned ? contract.updatedAt : null,
    },
  ];
}

// Replace with a fetch to `${process.env.NEXT_PUBLIC_API_URL}/contracts/${id}`
// once the endpoint returns real data. Returns null when there is no such
// contract.
export async function getContract(id: string): Promise<ContractDetail | null> {
  settleDemoPayments();
  const contract = findDemoContract(id);
  if (!contract) return null;

  return {
    ...contract,
    buyerName: DEMO_BUYER_NAME,
    terms: demoTerms(contract),
    signatures: demoSignatures(contract),
  };
}
