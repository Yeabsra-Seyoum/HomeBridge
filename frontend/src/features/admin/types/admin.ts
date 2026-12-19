import type { Role } from '@/types/auth';

export type VerificationState = 'PENDING' | 'APPROVED' | 'REJECTED';
export type CompanyVerificationFilter = VerificationState | 'ALL';

export type ListingState =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED';
export type AdminListingModerationFilter =
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED';

export type UserRoleFilter = Role | 'ALL';
export type UserSortField = 'createdAt' | 'updatedAt' | 'fullName' | 'email';
export type SortOrder = 'ASC' | 'DESC';

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AdminTransactionBucket {
  count: number;
  amountByCurrency: Record<string, number>;
}

export interface AdminMetrics {
  generatedAt: string;
  users: {
    total: number;
    byRole: Record<Role, number>;
    deactivated: number;
    newLast30Days: number;
  };
  companies: {
    total: number;
    byVerificationState: Record<VerificationState, number>;
  };
  agents: {
    total: number;
    byVerificationState: Record<VerificationState, number>;
  };
  listings: {
    total: number;
    byState: Record<ListingState, number>;
    archived: number;
  };
  contracts: {
    total: number;
    byState: Record<string, number>;
  };
  transactions?: {
    total: number;
    byStatus: Record<string, AdminTransactionBucket>;
    settledVolume: Record<string, number>;
  };
}

export interface AdminCompany {
  id: string;
  legalName: string;
  registrationNumber: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  proofDocumentRef: string | null;
  verificationState: VerificationState;
  decisionReason: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
  adminDecider: {
    id: string;
    fullName: string;
  } | null;
  _count: {
    agents: number;
    listings: number;
  };
}

export interface AdminCompaniesQuery {
  page?: number;
  limit?: number;
  verificationState?: CompanyVerificationFilter;
  search?: string;
}

export interface VerifyCompanyPayload {
  state: 'APPROVED' | 'REJECTED';
  reason?: string;
}

export interface AdminListingImage {
  id: string;
  fileRef: string;
  position: number;
}

export interface AdminListing {
  id: string;
  title: string;
  description: string;
  propertyType: string;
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
  finishingLevel: string;
  state: ListingState;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  images: AdminListingImage[];
  agent: {
    id: string;
    fullName: string;
    phone: string | null;
    verificationState?: VerificationState;
  };
  company: {
    id: string;
    legalName: string;
    contactEmail: string;
    contactPhone: string;
    verificationState?: VerificationState;
  };
}

export interface AdminListingsQuery {
  page?: number;
  limit?: number;
  state?: AdminListingModerationFilter;
  companyId?: string;
  search?: string;
}

export interface ReviewListingPayload {
  state: 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface AdminUsersQuery {
  page?: number;
  limit?: number;
  role?: UserRoleFilter;
  search?: string;
  sortBy?: UserSortField;
  sortOrder?: SortOrder;
}

export interface DeactivateUserResult {
  id: string;
  deletedAt: string;
}

export interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actorId: string | null;
  previousStatus: string | null;
  newStatus: string | null;
  reason: string | null;
  metadata: Record<string, unknown> | null;
  occurredAt: string;
  actor: {
    id: string;
    fullName: string;
    email: string;
    role: Role;
  } | null;
}

export interface AuditLogsQuery {
  page?: number;
  limit?: number;
  entityType?: string;
  entityId?: string;
  actorId?: string;
  action?: string;
  fromDate?: string;
  toDate?: string;
}

export interface MediaAssetDetail {
  id: string;
  category: string;
  fileRef: string;
  url: string | null;
  urlExpiresAt: string | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}
