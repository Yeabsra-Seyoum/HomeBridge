import { NextResponse, type NextRequest } from 'next/server';
import { decodeToken } from '@/features/auth/lib/jwt';
import onboardingOptions from '@/mocks/data/onboarding-options.json';
import {
  appendMockAuditLog,
  buildMockMetrics,
  getAdminMockStore,
  paginate,
  resolveMockActorId,
} from '@/mocks/server/admin-mock';
import {
  filterListings,
  inBudget,
  matchScore,
  mockListings,
  parseFilters,
} from '@/mocks/server/listing-filters';

// A stand-in for the NestJS API until its endpoints exist. Data comes from
// src/mocks/data/*.json, responses use the same envelope as the backend's
// TransformInterceptor and HttpExceptionFilter, and there is a short delay so
// loading states show. Set NEXT_PUBLIC_API_URL to use the real backend.

type Params = { params: Promise<{ path: string[] }> };

type StoredPreferences = {
  minBudget?: number;
  maxBudget?: number;
  preferredAreas?: string[];
  bedrooms?: number[];
  mustHaves?: string[];
};

// In-memory per-user store; survives hot reloads, resets on server restart.
const store = globalThis as typeof globalThis & {
  __hbMockPreferences?: Map<string, StoredPreferences>;
};
const preferencesByUser = (store.__hbMockPreferences ??= new Map());

// The signed-in user, from the backend access token the API client sends.
// The mock trusts the token without checking its signature; it is only a
// development stand-in.
function userIdFrom(request: NextRequest): string | null {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const claims = decodeToken(token);
  if (!claims || claims.type === 'refresh') return null;
  if (claims.exp && claims.exp * 1000 < Date.now()) return null;
  return claims.sub;
}

function delay() {
  return new Promise((resolve) =>
    setTimeout(resolve, 250 + Math.random() * 300),
  );
}

function ok(data: unknown, statusCode = 200) {
  return NextResponse.json(
    { success: true, statusCode, data, timestamp: new Date().toISOString() },
    { status: statusCode },
  );
}

function fail(
  request: NextRequest,
  statusCode: number,
  error: string,
  message: string | string[],
) {
  return NextResponse.json(
    {
      success: false,
      statusCode,
      timestamp: new Date().toISOString(),
      path: request.nextUrl.pathname,
      method: request.method,
      error,
      message,
    },
    { status: statusCode },
  );
}

function validatePreferences(body: unknown): {
  value?: StoredPreferences;
  errors: string[];
} {
  const errors: string[] = [];
  if (!body || typeof body !== 'object')
    return { errors: ['Body must be an object'] };
  const input = body as Record<string, unknown>;
  const value: StoredPreferences = {};

  for (const key of ['minBudget', 'maxBudget'] as const) {
    if (input[key] === undefined || input[key] === null) continue;
    if (typeof input[key] !== 'number' || !(input[key] > 0))
      errors.push(`${key} must be a positive number`);
    else value[key] = input[key];
  }
  if (value.minBudget && value.maxBudget && value.minBudget > value.maxBudget) {
    errors.push('minBudget must not be more than maxBudget');
  }

  const areas = input.preferredAreas ?? [];
  if (
    !Array.isArray(areas) ||
    areas.some((area) => !onboardingOptions.areas.includes(area))
  ) {
    errors.push('preferredAreas must only contain known areas');
  } else if (areas.length > onboardingOptions.maxAreas) {
    errors.push(
      `preferredAreas can have at most ${onboardingOptions.maxAreas} areas`,
    );
  } else value.preferredAreas = areas;

  const bedrooms = input.bedrooms ?? [];
  const bedroomValues = onboardingOptions.bedrooms.map(
    (option) => option.value,
  );
  if (
    !Array.isArray(bedrooms) ||
    bedrooms.some((item) => !bedroomValues.includes(item))
  ) {
    errors.push('bedrooms must be values from 0 to 4');
  } else value.bedrooms = bedrooms;

  const mustHaves = input.mustHaves ?? [];
  const mustHaveIds = onboardingOptions.mustHaves.map((option) => option.id);
  if (
    !Array.isArray(mustHaves) ||
    mustHaves.some((item) => !mustHaveIds.includes(item))
  ) {
    errors.push('mustHaves must only contain known features');
  } else value.mustHaves = mustHaves;

  return errors.length > 0 ? { errors } : { value, errors };
}

export async function GET(request: NextRequest, { params }: Params) {
  const path = (await params).path.join('/');
  await delay();

  const searchParams = request.nextUrl.searchParams;
  const adminStore = getAdminMockStore();

  switch (path) {
    case 'onboarding/options':
      return ok(onboardingOptions);

    case 'listings/count': {
      const filters = parseFilters(searchParams);
      const byArea = Object.fromEntries(
        onboardingOptions.areas.map((area) => [
          area,
          mockListings.filter(
            (listing) => listing.address === area && inBudget(listing, filters),
          ).length,
        ]),
      );
      return ok({ count: filterListings(filters).length, byArea });
    }

    case 'listings/matches': {
      const filters = parseFilters(searchParams);
      const limit = Math.min(Number(searchParams.get('limit')) || 3, 12);
      const matches = filterListings(filters)
        .map((listing) => ({
          ...listing,
          matchScore: matchScore(listing, filters),
        }))
        .sort((a, b) => b.matchScore - a.matchScore || a.price - b.price);
      return ok({ total: matches.length, listings: matches.slice(0, limit) });
    }

    case 'users/me/preferences': {
      const userId = userIdFrom(request);
      if (!userId) return fail(request, 401, 'Unauthorized', 'Unauthorized');
      return ok(preferencesByUser.get(userId) ?? null);
    }

    case 'admin/metrics':
      return ok(buildMockMetrics(adminStore));

    case 'admin/companies': {
      const page = Number(searchParams.get('page')) || 1;
      const limit = Number(searchParams.get('limit')) || 10;
      const verificationState =
        searchParams.get('verificationState') ?? 'PENDING';
      const search = (searchParams.get('search') ?? '').trim().toLowerCase();

      const filtered = adminStore.companies
        .filter((company) => {
          if (
            verificationState !== 'ALL' &&
            company.verificationState !== verificationState
          ) {
            return false;
          }
          if (search) {
            const haystack = `${company.legalName} ${company.registrationNumber} ${company.contactEmail}`.toLowerCase();
            if (!haystack.includes(search)) return false;
          }
          return true;
        })
        .sort(
          (a, b) =>
            new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
        );

      return ok(paginate(filtered, page, limit));
    }

    case 'admin/listings': {
      const page = Number(searchParams.get('page')) || 1;
      const limit = Number(searchParams.get('limit')) || 10;
      const state = searchParams.get('state') ?? 'PENDING_REVIEW';
      const companyId = searchParams.get('companyId');
      const search = (searchParams.get('search') ?? '').trim().toLowerCase();

      const filtered = adminStore.listings
        .filter((listing) => {
          if (listing.state !== state) return false;
          if (companyId && listing.company.id !== companyId) return false;
          if (search) {
            const haystack = `${listing.title} ${listing.company.legalName}`.toLowerCase();
            if (!haystack.includes(search)) return false;
          }
          return true;
        })
        .sort(
          (a, b) =>
            new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
        );

      return ok(paginate(filtered, page, limit));
    }

    case 'users': {
      const page = Number(searchParams.get('page')) || 1;
      const limit = Number(searchParams.get('limit')) || 10;
      const role = searchParams.get('role');
      const search = (searchParams.get('search') ?? '').trim().toLowerCase();
      const sortBy = searchParams.get('sortBy') ?? 'createdAt';
      const sortOrder = searchParams.get('sortOrder') === 'ASC' ? 1 : -1;

      const filtered = adminStore.users
        .filter((user) => {
          if (user.deletedAt) return false;
          if (role && user.role !== role) return false;
          if (search) {
            const haystack = `${user.fullName} ${user.email} ${user.phone ?? ''}`.toLowerCase();
            if (!haystack.includes(search)) return false;
          }
          return true;
        })
        .sort((a, b) => {
          if (sortBy === 'fullName' || sortBy === 'email') {
            return a[sortBy].localeCompare(b[sortBy]) * sortOrder;
          }
          const field = sortBy === 'updatedAt' ? 'updatedAt' : 'createdAt';
          return (
            (new Date(a[field]).getTime() - new Date(b[field]).getTime()) *
            sortOrder
          );
        });

      return ok(paginate(filtered, page, limit));
    }

    case 'admin/audit-logs': {
      const page = Number(searchParams.get('page')) || 1;
      const limit = Number(searchParams.get('limit')) || 10;
      const entityType = (searchParams.get('entityType') ?? '')
        .trim()
        .toLowerCase();
      const entityId = (searchParams.get('entityId') ?? '').trim();
      const actorId = (searchParams.get('actorId') ?? '').trim();
      const action = (searchParams.get('action') ?? '').trim().toLowerCase();
      const fromDate = searchParams.get('fromDate');
      const toDate = searchParams.get('toDate');

      if (fromDate && toDate && fromDate > toDate) {
        return fail(
          request,
          400,
          'Bad Request',
          'fromDate must be before toDate',
        );
      }

      const fromMs = fromDate ? new Date(fromDate).getTime() : null;
      const toMs = toDate
        ? new Date(
            /^\d{4}-\d{2}-\d{2}$/.test(toDate)
              ? `${toDate}T23:59:59.999Z`
              : toDate,
          ).getTime()
        : null;

      const filtered = adminStore.auditLogs
        .filter((entry) => {
          if (entityType && entry.entityType.toLowerCase() !== entityType) {
            return false;
          }
          if (entityId && entry.entityId !== entityId) return false;
          if (actorId && entry.actorId !== actorId) return false;
          if (action && entry.action.toLowerCase() !== action) return false;
          const time = new Date(entry.occurredAt).getTime();
          if (fromMs !== null && time < fromMs) return false;
          if (toMs !== null && time > toMs) return false;
          return true;
        })
        .sort(
          (a, b) =>
            new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
        );

      return ok(paginate(filtered, page, limit));
    }
  }

  const mediaMatch = /^media\/([^/]+)$/.exec(path);
  if (mediaMatch) {
    const asset = adminStore.media[mediaMatch[1]];
    if (!asset) return fail(request, 404, 'Not Found', 'File not found');
    return ok(asset);
  }

  return fail(request, 404, 'Not Found', `Cannot GET /${path}`);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const path = (await params).path.join('/');
  await delay();

  if (path === 'users/me/preferences') {
    const userId = userIdFrom(request);
    if (!userId) return fail(request, 401, 'Unauthorized', 'Unauthorized');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail(request, 400, 'Bad Request', 'Body must be JSON');
    }
    const { value, errors } = validatePreferences(body);
    if (!value) return fail(request, 400, 'Bad Request', errors);

    preferencesByUser.set(userId, value);
    return ok(value);
  }

  return fail(request, 404, 'Not Found', `Cannot PUT /${path}`);
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const path = (await params).path.join('/');
  await delay();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return fail(request, 400, 'Bad Request', 'Body must be JSON');
  }

  const adminStore = getAdminMockStore();
  const actorId = resolveMockActorId(userIdFrom(request));

  const companyMatch = /^admin\/companies\/([^/]+)\/verify$/.exec(path);
  if (companyMatch) {
    const company = adminStore.companies.find((c) => c.id === companyMatch[1]);
    if (!company) return fail(request, 404, 'Not Found', 'Company not found');

    const nextState = body.state;
    if (nextState !== 'APPROVED' && nextState !== 'REJECTED') {
      return fail(
        request,
        400,
        'Bad Request',
        'state must be APPROVED or REJECTED',
      );
    }
    if (company.verificationState === nextState) {
      return fail(
        request,
        409,
        'Conflict',
        `Company is already ${nextState}`,
      );
    }

    const reason =
      typeof body.reason === 'string' && body.reason.trim()
        ? body.reason.trim()
        : null;
    if (nextState === 'REJECTED' && !reason) {
      return fail(
        request,
        400,
        'Bad Request',
        'reason is required when rejecting',
      );
    }

    const previous = company.verificationState;
    const now = new Date().toISOString();
    company.verificationState = nextState;
    company.decisionReason = reason;
    company.decidedAt = now;
    company.updatedAt = now;
    company.adminDecider = { id: actorId, fullName: 'Abebe Kebede' };

    // Keep embedded company verificationState on mock listings in sync
    for (const listing of adminStore.listings) {
      if (listing.company.id === company.id) {
        listing.company.verificationState = nextState;
      }
    }

    const action =
      nextState === 'APPROVED'
        ? 'COMPANY_APPROVED'
        : previous === 'APPROVED'
          ? 'COMPANY_VERIFICATION_REVOKED'
          : 'COMPANY_REJECTED';

    appendMockAuditLog(adminStore, {
      entityType: 'Company',
      entityId: company.id,
      action,
      actorId,
      previousStatus: previous,
      newStatus: nextState,
      reason,
      metadata: null,
    });

    return ok(company);
  }

  const listingMatch = /^admin\/listings\/([^/]+)\/review$/.exec(path);
  if (listingMatch) {
    const listing = adminStore.listings.find((l) => l.id === listingMatch[1]);
    if (!listing) return fail(request, 404, 'Not Found', 'Listing not found');

    if (listing.state !== 'PENDING_REVIEW') {
      return fail(
        request,
        409,
        'Conflict',
        `Only listings awaiting review can be moderated (this one is ${listing.state})`,
      );
    }

    const nextState = body.state;
    if (nextState !== 'APPROVED' && nextState !== 'REJECTED') {
      return fail(
        request,
        400,
        'Bad Request',
        'state must be APPROVED or REJECTED',
      );
    }

    const rejectionReason =
      typeof body.rejectionReason === 'string' && body.rejectionReason.trim()
        ? body.rejectionReason.trim()
        : null;

    if (nextState === 'REJECTED' && !rejectionReason) {
      return fail(
        request,
        400,
        'Bad Request',
        'rejectionReason is required when rejecting',
      );
    }

    if (
      nextState === 'APPROVED' &&
      (listing.company.verificationState !== 'APPROVED' ||
        listing.agent.verificationState !== 'APPROVED')
    ) {
      return fail(
        request,
        409,
        'Conflict',
        'The listing’s company and agent must both be verified before it can be approved',
      );
    }

    const now = new Date().toISOString();
    listing.state = nextState;
    listing.rejectionReason = nextState === 'REJECTED' ? rejectionReason : null;
    listing.reviewedAt = now;
    listing.updatedAt = now;

    appendMockAuditLog(adminStore, {
      entityType: 'Listing',
      entityId: listing.id,
      action: nextState === 'APPROVED' ? 'LISTING_APPROVED' : 'LISTING_REJECTED',
      actorId,
      previousStatus: 'PENDING_REVIEW',
      newStatus: nextState,
      reason: listing.rejectionReason,
      metadata: null,
    });

    return ok(listing);
  }

  return fail(request, 404, 'Not Found', `Cannot PATCH /${path}`);
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const path = (await params).path.join('/');
  await delay();

  const userMatch = /^users\/([^/]+)$/.exec(path);
  if (userMatch) {
    const adminStore = getAdminMockStore();
    const actorId = resolveMockActorId(userIdFrom(request));
    const userId = userMatch[1];

    if (userId === actorId) {
      return fail(
        request,
        403,
        'Forbidden',
        'You cannot deactivate your own account',
      );
    }

    const user = adminStore.users.find((u) => u.id === userId && !u.deletedAt);
    if (!user) return fail(request, 404, 'Not Found', 'User not found');

    if (user.role === 'ADMIN') {
      return fail(
        request,
        403,
        'Forbidden',
        'Admin accounts cannot be deactivated',
      );
    }

    const deletedAt = new Date().toISOString();
    user.deletedAt = deletedAt;

    appendMockAuditLog(adminStore, {
      entityType: 'User',
      entityId: user.id,
      action: 'USER_DEACTIVATED',
      actorId,
      previousStatus: 'ACTIVE',
      newStatus: 'DEACTIVATED',
      reason: null,
      metadata: null,
    });

    return ok({ id: user.id, deletedAt });
  }

  return fail(request, 404, 'Not Found', `Cannot DELETE /${path}`);
}
