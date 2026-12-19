import type {
  AdminCompany,
  AdminListing,
  AdminMetrics,
  AdminUser,
  AuditLogEntry,
  MediaAssetDetail,
  PaginatedResult,
  VerificationState,
} from '@/features/admin/types/admin';
import type { Role } from '@/types/auth';

interface AdminMockStore {
  users: AdminUser[];
  companies: AdminCompany[];
  listings: AdminListing[];
  auditLogs: AuditLogEntry[];
  media: Record<string, MediaAssetDetail>;
}

const DEFAULT_ADMIN_ID = '11111111-1111-4111-8111-111111111111';

const initialMedia: Record<string, MediaAssetDetail> = {
  '99999999-9999-4999-8999-999999999901': {
    id: '99999999-9999-4999-8999-999999999901',
    category: 'PROOF_DOC',
    fileRef: '99999999-9999-4999-8999-999999999901',
    url: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=900&q=80&auto=format&fit=crop',
    urlExpiresAt: new Date(Date.now() + 3600_000).toISOString(),
    originalName: 'addis-horizon-trade-license-2026.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 428190,
    createdAt: '2026-12-08T09:00:00Z',
  },
  '99999999-9999-4999-8999-999999999902': {
    id: '99999999-9999-4999-8999-999999999902',
    category: 'PROOF_DOC',
    fileRef: '99999999-9999-4999-8999-999999999902',
    url: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=900&q=80&auto=format&fit=crop',
    urlExpiresAt: new Date(Date.now() + 3600_000).toISOString(),
    originalName: 'sheger-developers-registration.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 512040,
    createdAt: '2026-12-01T11:30:00Z',
  },
};

function createInitialStore(): AdminMockStore {
  const users: AdminUser[] = [
    {
      id: DEFAULT_ADMIN_ID,
      email: 'admin@homebridge.et',
      fullName: 'Abebe Kebede',
      phone: '+251911000001',
      role: 'ADMIN',
      createdAt: '2026-09-01T08:00:00Z',
      updatedAt: '2026-12-10T08:00:00Z',
      deletedAt: null,
    },
    {
      id: '22222222-2222-4222-8222-222222222201',
      email: 'selam.tesfaye@example.com',
      fullName: 'Selam Tesfaye',
      phone: '+251911223344',
      role: 'BUYER',
      createdAt: '2026-12-05T10:15:00Z',
      updatedAt: '2026-12-05T10:15:00Z',
      deletedAt: null,
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      email: 'dawit.bekele@shegerhomes.et',
      fullName: 'Dawit Bekele',
      phone: '+251911445566',
      role: 'AGENT',
      createdAt: '2026-11-22T09:30:00Z',
      updatedAt: '2026-12-03T14:20:00Z',
      deletedAt: null,
    },
    {
      id: '22222222-2222-4222-8222-222222222203',
      email: 'hana.tadesse@addishorizon.et',
      fullName: 'Hana Tadesse',
      phone: '+251912556677',
      role: 'AGENT',
      createdAt: '2026-12-09T12:00:00Z',
      updatedAt: '2026-12-09T12:00:00Z',
      deletedAt: null,
    },
    {
      id: '22222222-2222-4222-8222-222222222204',
      email: 'ops@addishorizon.et',
      fullName: 'Biniyam Girma',
      phone: '+251913778899',
      role: 'COMPANY',
      createdAt: '2026-12-08T08:45:00Z',
      updatedAt: '2026-12-08T08:45:00Z',
      deletedAt: null,
    },
    {
      id: '22222222-2222-4222-8222-222222222205',
      email: 'legal@shegerhomes.et',
      fullName: 'Tigist Mekonnen',
      phone: '+251911998877',
      role: 'COMPANY',
      createdAt: '2026-11-15T07:30:00Z',
      updatedAt: '2026-11-18T11:00:00Z',
      deletedAt: null,
    },
    {
      id: '22222222-2222-4222-8222-222222222206',
      email: 'yonas.ale@example.com',
      fullName: 'Yonas Alemu',
      phone: '+251922112233',
      role: 'BUYER',
      createdAt: '2026-12-12T16:40:00Z',
      updatedAt: '2026-12-12T16:40:00Z',
      deletedAt: null,
    },
  ];

  const companies: AdminCompany[] = [
    {
      id: '33333333-3333-4333-8333-333333333301',
      legalName: 'Addis Horizon Real Estate PLC',
      registrationNumber: 'ET-AA-2026-4810',
      address: 'Bole Medhanialem, Building 14, Addis Ababa',
      contactEmail: 'compliance@addishorizon.et',
      contactPhone: '+251913778899',
      proofDocumentRef: '99999999-9999-4999-8999-999999999901',
      verificationState: 'PENDING',
      decisionReason: null,
      decidedAt: null,
      createdAt: '2026-12-08T08:45:00Z',
      updatedAt: '2026-12-08T08:45:00Z',
      user: {
        id: '22222222-2222-4222-8222-222222222204',
        fullName: 'Biniyam Girma',
        email: 'ops@addishorizon.et',
        phone: '+251913778899',
      },
      adminDecider: null,
      _count: { agents: 2, listings: 1 },
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      legalName: 'Kazanchis Urban Properties SC',
      registrationNumber: 'ET-AA-2025-9921',
      address: 'Kazanchis Business District, Kirkos, Addis Ababa',
      contactEmail: 'hello@kazanchisurban.et',
      contactPhone: '+251911887766',
      proofDocumentRef: 'DOC-REF-KAZ-2025-9921',
      verificationState: 'PENDING',
      decisionReason: null,
      decidedAt: null,
      createdAt: '2026-12-10T14:20:00Z',
      updatedAt: '2026-12-10T14:20:00Z',
      user: {
        id: '22222222-2222-4222-8222-222222222207',
        fullName: 'Meron Hailu',
        email: 'meron@kazanchisurban.et',
        phone: '+251911887766',
      },
      adminDecider: null,
      _count: { agents: 1, listings: 0 },
    },
    {
      id: '33333333-3333-4333-8333-333333333303',
      legalName: 'Sheger Developers PLC',
      registrationNumber: 'ET-AA-2022-1104',
      address: 'Sarbet Road, Nifas Silk-Lafto, Addis Ababa',
      contactEmail: 'legal@shegerhomes.et',
      contactPhone: '+251911998877',
      proofDocumentRef: '99999999-9999-4999-8999-999999999902',
      verificationState: 'APPROVED',
      decisionReason: null,
      decidedAt: '2026-11-18T11:00:00Z',
      createdAt: '2026-11-15T07:30:00Z',
      updatedAt: '2026-11-18T11:00:00Z',
      user: {
        id: '22222222-2222-4222-8222-222222222205',
        fullName: 'Tigist Mekonnen',
        email: 'legal@shegerhomes.et',
        phone: '+251911998877',
      },
      adminDecider: {
        id: DEFAULT_ADMIN_ID,
        fullName: 'Abebe Kebede',
      },
      _count: { agents: 5, listings: 8 },
    },
    {
      id: '33333333-3333-4333-8333-333333333304',
      legalName: 'Blue Nile Estates Ltd',
      registrationNumber: 'ET-AA-2024-7340',
      address: 'CMC Michael, Yeka, Addis Ababa',
      contactEmail: 'info@bluenileestates.et',
      contactPhone: '+251914223311',
      proofDocumentRef: null,
      verificationState: 'REJECTED',
      decisionReason:
        'Missing renewed Ministry of Trade commercial registration certificate.',
      decidedAt: '2026-12-02T15:10:00Z',
      createdAt: '2026-11-29T10:00:00Z',
      updatedAt: '2026-12-02T15:10:00Z',
      user: {
        id: '22222222-2222-4222-8222-222222222208',
        fullName: 'Samuel Tadesse',
        email: 'samuel@bluenileestates.et',
        phone: '+251914223311',
      },
      adminDecider: {
        id: DEFAULT_ADMIN_ID,
        fullName: 'Abebe Kebede',
      },
      _count: { agents: 1, listings: 0 },
    },
  ];

  const listings: AdminListing[] = [
    {
      id: '44444444-4444-4444-8444-444444444401',
      title: 'Bole Medhanialem 3-Bedroom Luxury Apartment',
      description:
        'Bright corner residence with panoramic city views, backup generator, underground parking, and modern kitchen fittings.',
      propertyType: 'APARTMENT',
      city: 'Addis Ababa',
      subCity: 'Bole',
      areaOrAddress: 'Bole Medhanialem',
      bedrooms: 3,
      bathrooms: 2,
      sizeM2: 148,
      totalPrice: 14200000,
      pricePerM2: 95945.95,
      currency: 'ETB',
      paymentTerms: '30% down payment, 70% across 3 construction milestones',
      finishingLevel: 'LUXURY',
      state: 'PENDING_REVIEW',
      rejectionReason: null,
      reviewedAt: null,
      createdAt: '2026-12-11T09:15:00Z',
      updatedAt: '2026-12-11T09:15:00Z',
      images: [
        {
          id: 'img-1',
          fileRef:
            'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=900&q=75&auto=format&fit=crop',
          position: 0,
        },
        {
          id: 'img-2',
          fileRef:
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&q=75&auto=format&fit=crop',
          position: 1,
        },
      ],
      agent: {
        id: '55555555-5555-4555-8555-555555555501',
        fullName: 'Dawit Bekele',
        phone: '+251911445566',
        verificationState: 'APPROVED',
      },
      company: {
        id: '33333333-3333-4333-8333-333333333303',
        legalName: 'Sheger Developers PLC',
        contactEmail: 'legal@shegerhomes.et',
        contactPhone: '+251911998877',
        verificationState: 'APPROVED',
      },
    },
    {
      id: '44444444-4444-4444-8444-444444444402',
      title: 'CMC Executive 2-Bedroom Residence',
      description:
        'Newly completed apartment near CMC roundabout with balcony and 24/7 security.',
      propertyType: 'APARTMENT',
      city: 'Addis Ababa',
      subCity: 'Yeka',
      areaOrAddress: 'CMC Michael',
      bedrooms: 2,
      bathrooms: 2,
      sizeM2: 112,
      totalPrice: 9400000,
      pricePerM2: 83928.57,
      currency: 'ETB',
      paymentTerms: 'Full payment or 50% bank loan',
      finishingLevel: 'FULLY_FINISHED',
      state: 'PENDING_REVIEW',
      rejectionReason: null,
      reviewedAt: null,
      createdAt: '2026-12-12T10:30:00Z',
      updatedAt: '2026-12-12T10:30:00Z',
      images: [
        {
          id: 'img-3',
          fileRef:
            'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=900&q=75&auto=format&fit=crop',
          position: 0,
        },
      ],
      agent: {
        id: '55555555-5555-4555-8555-555555555502',
        fullName: 'Hana Tadesse',
        phone: '+251912556677',
        verificationState: 'PENDING',
      },
      company: {
        id: '33333333-3333-4333-8333-333333333301',
        legalName: 'Addis Horizon Real Estate PLC',
        contactEmail: 'compliance@addishorizon.et',
        contactPhone: '+251913778899',
        verificationState: 'PENDING',
      },
    },
    {
      id: '44444444-4444-4444-8444-444444444403',
      title: 'Sarbet Diplomatic Quarter Townhouse',
      description:
        'Spacious 4-bedroom townhouse with private courtyard and two-car garage.',
      propertyType: 'TOWNHOUSE',
      city: 'Addis Ababa',
      subCity: 'Nifas Silk-Lafto',
      areaOrAddress: 'Sarbet',
      bedrooms: 4,
      bathrooms: 3,
      sizeM2: 215,
      totalPrice: 24500000,
      pricePerM2: 113953.49,
      currency: 'ETB',
      paymentTerms: '40% upfront, 60% upon title deed transfer',
      finishingLevel: 'LUXURY',
      state: 'APPROVED',
      rejectionReason: null,
      reviewedAt: '2026-12-06T13:45:00Z',
      createdAt: '2026-12-04T11:00:00Z',
      updatedAt: '2026-12-06T13:45:00Z',
      images: [
        {
          id: 'img-4',
          fileRef:
            'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=900&q=75&auto=format&fit=crop',
          position: 0,
        },
      ],
      agent: {
        id: '55555555-5555-4555-8555-555555555501',
        fullName: 'Dawit Bekele',
        phone: '+251911445566',
        verificationState: 'APPROVED',
      },
      company: {
        id: '33333333-3333-4333-8333-333333333303',
        legalName: 'Sheger Developers PLC',
        contactEmail: 'legal@shegerhomes.et',
        contactPhone: '+251911998877',
        verificationState: 'APPROVED',
      },
    },
    {
      id: '44444444-4444-4444-8444-444444444404',
      title: 'Ayat Semi-Finished Studio Loft',
      description: 'Compact starter studio in Ayat Zone 2.',
      propertyType: 'STUDIO',
      city: 'Addis Ababa',
      subCity: 'Lemi Kura',
      areaOrAddress: 'Ayat',
      bedrooms: 1,
      bathrooms: 1,
      sizeM2: 48,
      totalPrice: 3600000,
      pricePerM2: 75000,
      currency: 'ETB',
      paymentTerms: 'Full payment',
      finishingLevel: 'SEMI_FINISHED',
      state: 'REJECTED',
      rejectionReason:
        'Uploaded photos show exterior construction only; please add interior layout photos.',
      reviewedAt: '2026-12-03T16:10:00Z',
      createdAt: '2026-12-01T09:00:00Z',
      updatedAt: '2026-12-03T16:10:00Z',
      images: [
        {
          id: 'img-5',
          fileRef:
            'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&q=75&auto=format&fit=crop',
          position: 0,
        },
      ],
      agent: {
        id: '55555555-5555-4555-8555-555555555501',
        fullName: 'Dawit Bekele',
        phone: '+251911445566',
        verificationState: 'APPROVED',
      },
      company: {
        id: '33333333-3333-4333-8333-333333333303',
        legalName: 'Sheger Developers PLC',
        contactEmail: 'legal@shegerhomes.et',
        contactPhone: '+251911998877',
        verificationState: 'APPROVED',
      },
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: '66666666-6666-4666-8666-666666666601',
      entityType: 'Listing',
      entityId: '44444444-4444-4444-8444-444444444403',
      action: 'LISTING_APPROVED',
      actorId: DEFAULT_ADMIN_ID,
      previousStatus: 'PENDING_REVIEW',
      newStatus: 'APPROVED',
      reason: null,
      metadata: { title: 'Sarbet Diplomatic Quarter Townhouse' },
      occurredAt: '2026-12-06T13:45:00Z',
      actor: {
        id: DEFAULT_ADMIN_ID,
        fullName: 'Abebe Kebede',
        email: 'admin@homebridge.et',
        role: 'ADMIN',
      },
    },
    {
      id: '66666666-6666-4666-8666-666666666602',
      entityType: 'Listing',
      entityId: '44444444-4444-4444-8444-444444444404',
      action: 'LISTING_REJECTED',
      actorId: DEFAULT_ADMIN_ID,
      previousStatus: 'PENDING_REVIEW',
      newStatus: 'REJECTED',
      reason:
        'Uploaded photos show exterior construction only; please add interior layout photos.',
      metadata: null,
      occurredAt: '2026-12-03T16:10:00Z',
      actor: {
        id: DEFAULT_ADMIN_ID,
        fullName: 'Abebe Kebede',
        email: 'admin@homebridge.et',
        role: 'ADMIN',
      },
    },
    {
      id: '66666666-6666-4666-8666-666666666603',
      entityType: 'Company',
      entityId: '33333333-3333-4333-8333-333333333304',
      action: 'COMPANY_REJECTED',
      actorId: DEFAULT_ADMIN_ID,
      previousStatus: 'PENDING',
      newStatus: 'REJECTED',
      reason:
        'Missing renewed Ministry of Trade commercial registration certificate.',
      metadata: null,
      occurredAt: '2026-12-02T15:10:00Z',
      actor: {
        id: DEFAULT_ADMIN_ID,
        fullName: 'Abebe Kebede',
        email: 'admin@homebridge.et',
        role: 'ADMIN',
      },
    },
    {
      id: '66666666-6666-4666-8666-666666666604',
      entityType: 'Company',
      entityId: '33333333-3333-4333-8333-333333333303',
      action: 'COMPANY_APPROVED',
      actorId: DEFAULT_ADMIN_ID,
      previousStatus: 'PENDING',
      newStatus: 'APPROVED',
      reason: null,
      metadata: { registrationNumber: 'ET-AA-2022-1104' },
      occurredAt: '2026-11-18T11:00:00Z',
      actor: {
        id: DEFAULT_ADMIN_ID,
        fullName: 'Abebe Kebede',
        email: 'admin@homebridge.et',
        role: 'ADMIN',
      },
    },
  ];

  return {
    users,
    companies,
    listings,
    auditLogs,
    media: initialMedia,
  };
}

const g = globalThis as typeof globalThis & {
  __hbAdminMockStore?: AdminMockStore;
};

export function getAdminMockStore(): AdminMockStore {
  return (g.__hbAdminMockStore ??= createInitialStore());
}

export function paginate<T>(
  items: T[],
  page: number,
  limit: number,
): PaginatedResult<T> {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const start = (safePage - 1) * safeLimit;
  return {
    items: items.slice(start, start + safeLimit),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPreviousPage: safePage > 1,
  };
}

export function buildMockMetrics(store: AdminMockStore): AdminMetrics {
  const activeUsers = store.users.filter((u) => !u.deletedAt);
  const deactivatedUsers = store.users.filter((u) => Boolean(u.deletedAt)).length;
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const byRole: Record<Role, number> = {
    BUYER: 0,
    AGENT: 0,
    COMPANY: 0,
    ADMIN: 0,
  };
  for (const user of activeUsers) {
    byRole[user.role] = (byRole[user.role] ?? 0) + 1;
  }

  const companyByState: Record<VerificationState, number> = {
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
  };
  for (const company of store.companies) {
    companyByState[company.verificationState] += 1;
  }

  const listingByState = {
    DRAFT: 0,
    PENDING_REVIEW: 0,
    APPROVED: 0,
    REJECTED: 0,
  };
  for (const listing of store.listings) {
    listingByState[listing.state] += 1;
  }

  return {
    generatedAt: new Date().toISOString(),
    users: {
      total: activeUsers.length,
      byRole,
      deactivated: deactivatedUsers,
      newLast30Days: activeUsers.filter(
        (u) => new Date(u.createdAt).getTime() >= thirtyDaysAgo,
      ).length,
    },
    companies: {
      total: store.companies.length,
      byVerificationState: companyByState,
    },
    agents: {
      total: 8,
      byVerificationState: {
        PENDING: 2,
        APPROVED: 5,
        REJECTED: 1,
      },
    },
    listings: {
      total: store.listings.length,
      byState: listingByState,
      archived: 1,
    },
    contracts: {
      total: 6,
      byState: {
        DRAFT: 1,
        AWAITING_SIGNATURES: 2,
        SIGNED: 3,
      },
    },
    transactions: {
      total: 4,
      byStatus: {
        VERIFIED: { count: 2, amountByCurrency: { ETB: 1194000 } },
        PAID: { count: 1, amountByCurrency: { ETB: 435000 } },
        FAILED: { count: 1, amountByCurrency: { ETB: 1240000 } },
      },
      settledVolume: { ETB: 1629000 },
    },
  };
}

export function appendMockAuditLog(
  store: AdminMockStore,
  entry: Omit<AuditLogEntry, 'id' | 'occurredAt' | 'actor'>,
) {
  const actorUser = entry.actorId
    ? store.users.find((u) => u.id === entry.actorId)
    : undefined;
  const fallbackAdmin = store.users.find((u) => u.role === 'ADMIN');
  const actor = actorUser ?? fallbackAdmin;

  store.auditLogs.unshift({
    id: `66666666-6666-4666-8666-${Date.now().toString().slice(-12).padStart(12, '0')}`,
    occurredAt: new Date().toISOString(),
    actor: actor
      ? {
          id: actor.id,
          fullName: actor.fullName,
          email: actor.email,
          role: actor.role,
        }
      : null,
    ...entry,
  });
}

export function resolveMockActorId(userId: string | null): string {
  return userId ?? DEFAULT_ADMIN_ID;
}
