import { ListingState, Prisma } from '../../generated/prisma/client';

export const LISTING_INCLUDE = {
  images: {
    orderBy: { position: 'asc' },
    select: { id: true, fileRef: true, position: true },
  },
  agent: {
    select: {
      id: true,
      userId: true,
      verificationState: true,
      user: { select: { fullName: true, phone: true } },
    },
  },
  company: {
    select: {
      id: true,
      userId: true,
      legalName: true,
      contactEmail: true,
      contactPhone: true,
      verificationState: true,
    },
  },
} satisfies Prisma.ListingInclude;

export type ListingWithRelations = Prisma.ListingGetPayload<{
  include: typeof LISTING_INCLUDE;
}>;

export interface ListingImageResponse {
  id: string;
  fileRef: string;
  position: number;
}

export interface ListingResponse {
  id: string;
  title: string;
  description: string;
  propertyType: ListingWithRelations['propertyType'];
  city: string;
  subCity: string;
  areaOrAddress: string;
  bedrooms: number;
  bathrooms: number;
  sizeM2: number;
  totalPrice: number;
  pricePerM2: number;
  currency: string;
  paymentTerms: string;
  finishingLevel: ListingWithRelations['finishingLevel'];
  state: ListingState;
  rejectionReason: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  images: ListingImageResponse[];
  agent: { id: string; fullName: string; phone: string | null };
  company: {
    id: string;
    legalName: string;
    contactEmail: string;
    contactPhone: string;
  };
}

export function formatListingResponse(
  listing: ListingWithRelations,
): ListingResponse {
  const sizeM2 = listing.sizeM2.toNumber();
  const totalPrice = listing.totalPrice.toNumber();

  return {
    id: listing.id,
    title: listing.title,
    description: listing.description,
    propertyType: listing.propertyType,
    city: listing.city,
    subCity: listing.subCity,
    areaOrAddress: listing.areaOrAddress,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    sizeM2,
    totalPrice,
    pricePerM2: sizeM2 > 0 ? Math.round((totalPrice / sizeM2) * 100) / 100 : 0,
    currency: listing.currency,
    paymentTerms: listing.paymentTerms,
    finishingLevel: listing.finishingLevel,
    state: listing.state,
    rejectionReason: listing.rejectionReason,
    reviewedAt: listing.reviewedAt,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
    images: listing.images,
    agent: {
      id: listing.agent.id,
      fullName: listing.agent.user.fullName,
      phone: listing.agent.user.phone,
    },
    company: {
      id: listing.company.id,
      legalName: listing.company.legalName,
      contactEmail: listing.company.contactEmail,
      contactPhone: listing.company.contactPhone,
    },
  };
}
