import { NextResponse, type NextRequest } from 'next/server';
import { decodeToken } from '@/features/auth/lib/jwt';
import onboardingOptions from '@/mocks/data/onboarding-options.json';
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

  switch (path) {
    case 'onboarding/options':
      return ok(onboardingOptions);

    case 'listings/count': {
      const filters = parseFilters(request.nextUrl.searchParams);
      // Per-area counts use the budget only, so each chip shows how many homes
      // in budget that area has.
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
      const filters = parseFilters(request.nextUrl.searchParams);
      const limit = Math.min(
        Number(request.nextUrl.searchParams.get('limit')) || 3,
        12,
      );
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
