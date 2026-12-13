export type VerificationState = 'PENDING' | 'APPROVED' | 'REJECTED';

export type ListingState =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED';

export interface CompanyProfile {
  id: string;
  legalName: string;
  registrationNumber: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  accountLoginEmail: string;
  proofDocumentName: string;
  proofDocumentSize: string;
  proofDocumentRef: string;
  verificationState: VerificationState;
  decisionReason?: string;
  submittedAt: string;
  decidedAt?: string;
}

export interface CompanyAgent {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  verificationState: VerificationState;
  decisionReason?: string;
  appliedAt: string;
  decidedAt?: string;
  listingsCount: number;
}

export interface CompanyListing {
  id: string;
  title: string;
  neighborhood: string;
  city: string;
  propertyType: string;
  bedrooms: number;
  bathrooms: number;
  sizeM2: number;
  totalPrice: number;
  currency: 'ETB';
  paymentTerms: string;
  finishingLevel: string;
  state: ListingState;
  rejectionReason?: string;
  agentId: string;
  agentName: string;
  imageUrl: string;
  updatedAt: string;
}

export interface CompanyStoreSnapshot {
  profile: CompanyProfile;
  agents: CompanyAgent[];
  listings: CompanyListing[];
}
