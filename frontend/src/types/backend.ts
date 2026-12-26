// Response shapes returned by the NestJS backend (backend/src/modules).
// Field names follow the JSON the controllers emit, not the Prisma models.

export type BackendRole = 'ADMIN' | 'COMPANY' | 'AGENT' | 'BUYER';
export type BackendVerificationState = 'PENDING' | 'APPROVED' | 'REJECTED';
export type BackendListingState =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED';
export type BackendPropertyType =
  | 'APARTMENT'
  | 'VILLA'
  | 'CONDOMINIUM'
  | 'TOWNHOUSE'
  | 'PENTHOUSE'
  | 'COMMERCIAL'
  | 'OTHER';
export type BackendFinishingLevel =
  | 'RAW'
  | 'SEMI_FINISHED'
  | 'FULLY_FINISHED'
  | 'LUXURY';
export type BackendContractState = 'DRAFT' | 'AWAITING_SIGNATURES' | 'SIGNED';
export type BackendContractType = 'RESERVATION' | 'PURCHASE';
export type BackendPaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'VERIFIED';

// Every list endpoint wraps its rows in this pagination envelope.
export type BackendPaginated<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type BackendListingImage = {
  id: string;
  fileRef: string;
  position: number;
};

// GET /listings, /listings/:id, /listings/my/listings, /listings/saved/all.
export type BackendListing = {
  id: string;
  title: string;
  description: string;
  propertyType: string;
  city: string;
  subCity: string | null;
  areaOrAddress: string;
  bedrooms: number;
  bathrooms: number;
  sizeM2: number;
  totalPrice: number;
  pricePerM2: number;
  currency: string;
  paymentTerms: string;
  finishingLevel: string;
  state?: BackendListingState;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  images: BackendListingImage[];
  agent: { id: string; fullName: string; phone: string | null };
  company: {
    id: string;
    legalName: string;
    contactEmail: string;
    contactPhone: string;
  };
  savedAt?: string;
};

// GET /companies — public rows.
export type BackendPublicCompany = {
  id: string;
  legalName: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  verificationState: BackendVerificationState;
  createdAt: string;
  updatedAt: string;
  activeListingsCount: number;
};

// GET /companies/me — own company record plus team stats.
export type BackendMyCompany = {
  id: string;
  userId: string;
  legalName: string;
  registrationNumber: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  proofDocumentRef: string;
  verificationState: BackendVerificationState;
  decisionReason: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
  teamStats: {
    totalAgents: number;
    pendingAgents: number;
    approvedAgents: number;
    rejectedAgents: number;
  };
  activeListingsCount: number;
};

// GET /companies/me/agents rows.
export type BackendCompanyAgent = {
  id: string;
  userId: string;
  companyId: string;
  verificationState: BackendVerificationState;
  decisionReason: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    createdAt: string;
  };
};

// GET /contracts rows and GET /contracts/:id.
export type BackendContract = {
  id: string;
  type: BackendContractType;
  listingId: string;
  buyerId: string;
  agentId: string;
  companyId: string | null;
  agreedPrice: number;
  terms: string;
  state: BackendContractState;
  pdfRef: string | null;
  pdfHash: string | null;
  createdAt: string;
  updatedAt: string;
  signedAt: string | null;
  signatureStatus: {
    buyerSigned: boolean;
    agentSigned: boolean;
    isPartiallySigned: boolean;
    signedCount: number;
  };
  listing: {
    id: string;
    title: string;
    city: string;
    subCity: string | null;
    areaOrAddress: string;
    images?: BackendListingImage[];
  };
  buyer: { id: string; fullName: string; email: string };
  agent: { id: string; userId: string; fullName: string; email: string };
  company: { id: string; legalName: string } | null;
  signatures: Array<{
    id: string;
    signerId: string;
    signerName: string;
    signerRole: string;
    signatureImageRef: string;
    signedAt: string;
  }>;
};

// GET /payments rows.
export type BackendPayment = {
  id: string;
  buyerId: string;
  companyId: string | null;
  contractId: string | null;
  listingId: string | null;
  amount: number;
  currency: string;
  status: BackendPaymentStatus;
  createdAt: string;
  updatedAt: string;
  buyer?: { id: string; fullName: string; email: string };
  company?: { id: string; legalName: string } | null;
  contract?: BackendContract | null;
  listing?: BackendListing | null;
};

// GET /chat/conversations rows.
export type BackendConversation = {
  id: string;
  createdAt: string;
  updatedAt: string;
  listing: { id: string; title: string } | null;
  buyer: { userId: string; fullName: string };
  agent: { id: string; userId: string; fullName: string };
  lastMessage: {
    id: string;
    conversationId: string;
    senderId: string;
    body: string;
    sentAt: string;
    isRead: boolean;
  } | null;
  unreadCount: number;
};

export type BackendMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  sentAt: string;
  isRead: boolean;
};

// GET /admin/companies rows.
export type BackendAdminCompany = {
  id: string;
  legalName: string;
  registrationNumber: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  proofDocumentRef: string;
  verificationState: BackendVerificationState;
  decisionReason: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; fullName: string; email: string };
  adminDecider: { id: string; fullName: string } | null;
  _count: { agents: number; listings: number };
};

// GET /admin/audit-logs rows.
export type BackendAuditLog = {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actorId: string | null;
  previousStatus: string | null;
  newStatus: string | null;
  reason: string | null;
  occurredAt: string;
  actor: { id: string; fullName: string; email: string; role: string } | null;
};

// GET /users/me/preferences.
export type BackendPreferences = {
  id: string;
  buyerId: string;
  budgetMin: number | null;
  budgetMax: number | null;
  locations: string[];
  propertyTypes: string[];
  bedrooms: number | null;
  sizeMin: number | null;
  sizeMax: number | null;
  createdAt: string;
  updatedAt: string;
};

// GET /recommendations rows.
export type BackendRecommendation = BackendListing & {
  score: number;
  matchReasons: string[];
  userRating: boolean | null;
};
