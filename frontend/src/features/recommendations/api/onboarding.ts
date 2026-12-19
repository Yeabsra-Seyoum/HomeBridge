import type { ApiClient } from '@/lib/api-client';
import type { ListingCardData } from '@/features/listings/types/listing';
import type {
  BackendPaginated,
  BackendPreferences,
  BackendRecommendation,
} from '@/types/backend';
import type { BedroomOption, Preferences } from '../types/preferences';

// Onboarding quiz endpoints. The option catalogue is static (the areas,
// budgets and must-haves HomeBridge curates), while live counts and matches
// come from the real recommendations endpoint, and answers are persisted with
// PUT /users/me/preferences.
export type BudgetOption = {
  id: string;
  label: string;
  minBudget?: number;
  maxBudget?: number;
};
export type MustHaveOption = { id: string; label: string; icon: string };
export type OnboardingOptions = {
  maxAreas: number;
  budgets: BudgetOption[];
  areas: string[];
  bedrooms: { value: BedroomOption; label: string }[];
  mustHaves: MustHaveOption[];
};
export type OnboardingAnswers = {
  budgetId?: string;
  areas: string[];
  bedrooms: BedroomOption[];
  mustHaves: string[];
};
export type ListingCount = { count: number; byArea: Record<string, number> };
export type MatchedListing = ListingCardData & {
  matchScore: number;
  verified?: boolean;
};

const AREAS = [
  'Bole',
  'CMC',
  'Sarbet',
  'Ayat',
  'Kazanchis',
  'Summit',
  'Gerji',
  'Yeka',
];

const OPTIONS: OnboardingOptions = {
  maxAreas: 5,
  budgets: [
    { id: 'under-5m', label: 'Under ETB 5M', maxBudget: 5_000_000 },
    { id: '5m-10m', label: 'ETB 5M – 10M', minBudget: 5_000_000, maxBudget: 10_000_000 },
    { id: '10m-20m', label: 'ETB 10M – 20M', minBudget: 10_000_000, maxBudget: 20_000_000 },
    { id: '20m-plus', label: 'Over ETB 20M', minBudget: 20_000_000 },
  ],
  areas: AREAS,
  bedrooms: [
    { value: 0, label: 'Studio' },
    { value: 1, label: '1 bedroom' },
    { value: 2, label: '2 bedrooms' },
    { value: 3, label: '3 bedrooms' },
    { value: 4, label: '4+ bedrooms' },
  ],
  mustHaves: [
    { id: 'parking', label: 'Parking', icon: 'car' },
    { id: 'elevator', label: 'Elevator', icon: 'arrow-up' },
    { id: 'backup-power', label: 'Backup power', icon: 'zap' },
    { id: 'security', label: '24/7 security', icon: 'shield' },
    { id: 'gym', label: 'Gym', icon: 'dumbbell' },
  ],
};

export function budgetFor(
  options: OnboardingOptions | null,
  budgetId?: string,
) {
  return options?.budgets.find((budget) => budget.id === budgetId);
}

export function toQuery(
  answers: OnboardingAnswers,
  options: OnboardingOptions | null,
) {
  const budget = budgetFor(options, answers.budgetId);
  return {
    minBudget: budget?.minBudget,
    maxBudget: budget?.maxBudget,
    areas: answers.areas.length > 0 ? answers.areas : undefined,
    bedrooms: answers.bedrooms.length > 0 ? answers.bedrooms : undefined,
    mustHaves: answers.mustHaves.length > 0 ? answers.mustHaves : undefined,
  };
}

// The saved shape. preferredArea keeps the For You page filters working.
export function toPreferences(
  answers: OnboardingAnswers,
  options: OnboardingOptions | null,
): Preferences {
  const budget = budgetFor(options, answers.budgetId);
  return {
    minBudget: budget?.minBudget,
    maxBudget: budget?.maxBudget,
    preferredArea: answers.areas[0],
    preferredAreas: answers.areas,
    bedrooms: answers.bedrooms,
    mustHaves: answers.mustHaves,
  };
}

export const getOnboardingOptions = (
  _api: ApiClient,
  _signal?: AbortSignal,
) =>
  Promise.resolve({
    success: true as const,
    data: OPTIONS,
  });

function toRecommendationQuery(
  answers: OnboardingAnswers,
  options: OnboardingOptions | null,
) {
  const query = toQuery(answers, options);
  return {
    preferredCity: query.areas?.[0],
    maxBudget: query.maxBudget,
    limit: 3,
    page: 1,
  };
}

function toMatchedListing(
  recommendation: BackendRecommendation,
): MatchedListing {
  return {
    id: recommendation.id,
    title: recommendation.title,
    price: Number(recommendation.totalPrice),
    currency: recommendation.currency,
    propertyType: recommendation.propertyType,
    bedrooms: recommendation.bedrooms,
    bathrooms: recommendation.bathrooms,
    squareMeters: Number(recommendation.sizeM2),
    address: recommendation.areaOrAddress,
    city: recommendation.city,
    images: [],
    companyName: recommendation.company?.legalName ?? 'HomeBridge partner',
    paymentTerms: recommendation.paymentTerms,
    matchScore: recommendation.score,
    verified: true,
  };
}

export const getListingCount = (
  api: ApiClient,
  answers: OnboardingAnswers,
  options: OnboardingOptions | null,
  signal?: AbortSignal,
) =>
  api
    .get<BackendPaginated<BackendRecommendation>>(
      '/recommendations',
      {
        query: { ...toRecommendationQuery(answers, options), limit: 1 },
        signal,
      },
    )
    .then((result) =>
      result.success
        ? {
            success: true as const,
            data: {
              count: result.data.total ?? result.data.items?.length ?? 0,
              byArea: {},
            },
          }
        : result,
    );

export const getMatches = (
  api: ApiClient,
  answers: OnboardingAnswers,
  options: OnboardingOptions | null,
  limit = 3,
) =>
  api
    .get<BackendPaginated<BackendRecommendation>>('/recommendations', {
      query: { ...toRecommendationQuery(answers, options), limit },
    })
    .then((result) =>
      result.success
        ? {
            success: true as const,
            data: {
              total: result.data.total ?? 0,
              listings: (result.data.items ?? []).map(toMatchedListing),
            },
          }
        : result,
    );

// Persists the quiz answers as the buyer's saved preferences. The backend
// stores one budget range, up to 20 locations and a single bedroom count, so
// the first selected bedroom is stored and the rest rank the feed client-side.
export const savePreferences = (api: ApiClient, preferences: Preferences) =>
  api
    .put<BackendPreferences>('/users/me/preferences', {
      budgetMin: preferences.minBudget,
      budgetMax: preferences.maxBudget,
      locations: preferences.preferredAreas ?? [],
      bedrooms: preferences.bedrooms?.[0] ?? null,
      propertyTypes: preferences.propertyType
        ? [preferences.propertyType.toUpperCase().replace(/[\s-]+/g, '_')]
        : [],
    })
    .then((result) =>
      result.success
        ? {
            success: true as const,
            data: {
              minBudget: result.data?.budgetMin ?? undefined,
              maxBudget: result.data?.budgetMax ?? undefined,
              preferredArea: result.data?.locations?.[0],
              preferredAreas: result.data?.locations ?? [],
              bedrooms:
                result.data?.bedrooms === null
                  ? undefined
                  : ([result.data.bedrooms] as BedroomOption[] | undefined),
            },
          }
        : result,
    );
