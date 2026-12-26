// Server-side loaders for the admin dashboard: company verification queue,
// listing moderation queue and the audit log, mapped into render-ready rows.
import type {
  BackendAdminCompany,
  BackendAuditLog,
  BackendListing,
  BackendPaginated,
} from '@/types/backend';
import { listingImageUrl } from '@/features/listings/api/mappers';
import {
  finishingLabel,
  propertyTypeLabel,
} from '@/features/listings/types/options';
import { getServerToken, serverGetPage } from '@/lib/server/api';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export type AdminCompanyRow = {
  id: string;
  legalName: string;
  registrationNumber: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  verificationState: 'PENDING' | 'APPROVED' | 'REJECTED';
  decisionReason: string | null;
  decidedAt: string | null;
  createdAt: string;
  ownerName: string;
  ownerEmail: string;
  agentsCount: number;
  listingsCount: number;
  /** null when the company has no uploaded document (demo companies) */
  proofDocumentId: string | null;
};

export type AdminListingRow = {
  id: string;
  title: string;
  city: string;
  area: string;
  totalPrice: number;
  currency: string;
  companyName: string;
  agentName: string;
  state: 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  createdAt: string;
  description: string;
  propertyType: string;
  finishingLevel: string;
  bedrooms: number;
  bathrooms: number;
  sizeM2: number;
  pricePerM2: number;
  paymentTerms: string;
  images: string[];
};

export type AdminAuditRow = {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actorName: string;
  actorEmail: string;
  reason: string | null;
  createdAt: string;
};

export async function getAdminCompanies(
  verificationState?: 'PENDING' | 'APPROVED' | 'REJECTED',
): Promise<AdminCompanyRow[]> {
  const token = await getServerToken();
  if (!token) return [];
  const page = await serverGetPage<BackendAdminCompany>('admin/companies', {
    page: 1,
    limit: 100,
    verificationState,
  }, token);
  return page.items.map((company) => ({
    id: company.id,
    legalName: company.legalName,
    registrationNumber: company.registrationNumber,
    address: company.address,
    contactEmail: company.contactEmail,
    contactPhone: company.contactPhone,
    verificationState: company.verificationState,
    decisionReason: company.decisionReason,
    decidedAt: company.decidedAt,
    createdAt: company.createdAt,
    ownerName: company.user?.fullName ?? 'Company owner',
    ownerEmail: company.user?.email ?? '',
    agentsCount: company._count?.agents ?? 0,
    listingsCount: company._count?.listings ?? 0,
    proofDocumentId: UUID.test(company.proofDocumentRef)
      ? company.proofDocumentRef
      : null,
  }));
}

export async function getAdminListings(
  state?: 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED',
): Promise<AdminListingRow[]> {
  const token = await getServerToken();
  if (!token) return [];
  const page = await serverGetPage<BackendListing>('admin/listings', {
    page: 1,
    limit: 100,
    state,
  }, token);
  return page.items.map((listing) => ({
    id: listing.id,
    title: listing.title,
    city: listing.city,
    area: listing.areaOrAddress,
    totalPrice: Number(listing.totalPrice),
    currency: listing.currency,
    companyName: listing.company?.legalName ?? 'HomeBridge partner',
    agentName: listing.agent?.fullName ?? 'Agent',
    state: listing.state ?? 'PENDING_REVIEW',
    rejectionReason: listing.rejectionReason ?? null,
    createdAt: listing.createdAt,
    description: listing.description,
    propertyType: propertyTypeLabel(listing.propertyType),
    finishingLevel: finishingLabel(listing.finishingLevel),
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    sizeM2: Number(listing.sizeM2),
    pricePerM2: Number(listing.pricePerM2),
    paymentTerms: listing.paymentTerms,
    images: (listing.images ?? [])
      .map((image) => listingImageUrl(image.fileRef))
      .filter((url): url is string => Boolean(url)),
  }));
}

export async function getAdminAuditLogs(): Promise<AdminAuditRow[]> {
  const token = await getServerToken();
  if (!token) return [];
  const page = await serverGetPage<BackendAuditLog>('admin/audit-logs', {
    page: 1,
    limit: 100,
  }, token);
  return page.items.map((entry) => ({
    id: entry.id,
    entityType: entry.entityType,
    entityId: entry.entityId,
    action: entry.action,
    actorName: entry.actor?.fullName ?? 'System',
    actorEmail: entry.actor?.email ?? '',
    reason: entry.reason,
    createdAt: entry.occurredAt,
  }));
}
