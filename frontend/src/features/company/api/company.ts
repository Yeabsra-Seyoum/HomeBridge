// Server-side loaders for the company dashboard: own company record with
// team stats (GET /companies/me), the company's listings in every state
// (GET /listings/my/listings) and the agent roster awaiting decisions
// (GET /companies/me/agents). Rows are mapped into the shapes the existing
// dashboard views render.
import type {
  BackendCompanyAgent,
  BackendListing,
  BackendMyCompany,
  BackendPaginated,
} from '@/types/backend';
import { getServerToken, serverGetPage } from '@/lib/server/api';
import { backendFetch } from '@/features/auth/server/backend';
import type {
  CompanyAgent,
  CompanyListing,
  CompanyProfile,
} from '../types/company';

export type CompanyWorkspace = {
  profile: CompanyProfile;
  agents: CompanyAgent[];
  listings: CompanyListing[];
};

const FINISHING_LABELS: Record<string, string> = {
  RAW: 'Raw',
  SEMI_FINISHED: 'Semi-Finished',
  FULLY_FINISHED: 'Fully Finished',
  LUXURY: 'Luxury',
};

export function finishingLabel(value: string): string {
  return FINISHING_LABELS[value] ?? value;
}

export function finishingEnum(label: string): string {
  const entry = Object.entries(FINISHING_LABELS).find(
    ([, text]) => text === label,
  );
  return entry?.[0] ?? 'FULLY_FINISHED';
}

const PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&q=80&auto=format&fit=crop';

function toCompanyListing(listing: BackendListing): CompanyListing {
  const image = listing.images?.[0]?.fileRef;
  return {
    id: listing.id,
    title: listing.title,
    neighborhood: listing.areaOrAddress,
    city: listing.city,
    propertyType: listing.propertyType,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    sizeM2: Number(listing.sizeM2),
    totalPrice: Number(listing.totalPrice),
    currency: 'ETB',
    paymentTerms: listing.paymentTerms,
    finishingLevel: finishingLabel(listing.finishingLevel),
    state: listing.state ?? 'DRAFT',
    rejectionReason: listing.rejectionReason ?? undefined,
    agentId: listing.agent?.id ?? '',
    agentName: listing.agent?.fullName ?? 'Company agent',
    imageUrl:
      image && (/^https?:\/\//.test(image) || image.startsWith('/'))
        ? image
        : PLACEHOLDER_IMAGE,
    updatedAt: listing.updatedAt,
  };
}

function toCompanyAgent(agent: BackendCompanyAgent): CompanyAgent {
  return {
    id: agent.id,
    fullName: agent.user?.fullName ?? 'Agent',
    email: agent.user?.email ?? '',
    phone: agent.user?.phone ?? '',
    verificationState: agent.verificationState,
    decisionReason: agent.decisionReason ?? undefined,
    appliedAt: agent.createdAt,
    decidedAt: agent.decidedAt ?? undefined,
    // Per-agent listing counts are not part of the roster response yet.
    listingsCount: 0,
  };
}

function toCompanyProfile(
  company: BackendMyCompany,
  loginEmail: string,
): CompanyProfile {
  return {
    id: company.id,
    legalName: company.legalName,
    registrationNumber: company.registrationNumber,
    address: company.address,
    contactEmail: company.contactEmail,
    contactPhone: company.contactPhone,
    accountLoginEmail: loginEmail,
    proofDocumentName: 'Proof of registration',
    proofDocumentSize: 'on file',
    proofDocumentRef: company.proofDocumentRef,
    verificationState: company.verificationState,
    decisionReason: company.decisionReason ?? undefined,
    submittedAt: company.createdAt,
    decidedAt: company.decidedAt ?? undefined,
  };
}

// Loads everything the four company dashboard pages render. Returns null when
// the session or backend is unavailable so the page can show an error state.
export async function getCompanyWorkspace(): Promise<CompanyWorkspace | null> {
  const token = await getServerToken();
  if (!token) return null;
  const [companyResult, listingsPage, agentsPage, me] = await Promise.all([
    backendFetch<BackendMyCompany>('companies/me', { token }),
    serverGetPage<BackendListing>(
      'listings/my/listings',
      { page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'DESC' },
      token,
    ),
    serverGetPage<BackendCompanyAgent>(
      'companies/me/agents',
      { page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'DESC' },
      token,
    ),
    backendFetch<{ email: string }>('auth/me', { token }),
  ]);
  if (!companyResult.ok) return null;
  const company = companyResult.data;
  return {
    profile: toCompanyProfile(
      company,
      me.ok ? me.data.email : company.contactEmail,
    ),
    listings: listingsPage.items.map(toCompanyListing),
    agents: agentsPage.items.map(toCompanyAgent),
  };
}

// Loads only the pieces a page needs, to keep dashboards fast.
export async function getCompanyProfile(): Promise<CompanyProfile | null> {
  const token = await getServerToken();
  if (!token) return null;
  const [companyResult, me] = await Promise.all([
    backendFetch<BackendMyCompany>('companies/me', { token }),
    backendFetch<{ email: string }>('auth/me', { token }),
  ]);
  if (!companyResult.ok) return null;
  return toCompanyProfile(
    companyResult.data,
    me.ok ? me.data.email : companyResult.data.contactEmail,
  );
}

export async function getCompanyListings(): Promise<CompanyListing[]> {
  const token = await getServerToken();
  if (!token) return [];
  const page = await serverGetPage<BackendListing>(
    'listings/my/listings',
    { page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'DESC' },
    token,
  );
  return page.items.map(toCompanyListing);
}

export async function getCompanyAgents(): Promise<CompanyAgent[]> {
  const token = await getServerToken();
  if (!token) return [];
  const page = await serverGetPage<BackendCompanyAgent>(
    'companies/me/agents',
    { page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'DESC' },
    token,
  );
  return page.items.map(toCompanyAgent);
}

// Pending agent count for the sidebar badge on the company dashboard shell.
export async function getPendingAgentsCount(): Promise<number> {
  const token = await getServerToken();
  if (!token) return 0;
  const result = await backendFetch<BackendMyCompany>('companies/me', {
    token,
  });
  return result.ok ? (result.data.teamStats?.pendingAgents ?? 0) : 0;
}
