import type { ApiClient } from '@/lib/api-client';
import type { ListingCardData } from '@/features/listings/types/listing';
import type { BedroomOption, Preferences } from '../types/preferences';

// Onboarding endpoints. Served by the mock backend (src/app/api/mock) until
// the NestJS endpoints exist; the paths and shapes are the contract.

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

export const getOnboardingOptions = (api: ApiClient, signal?: AbortSignal) =>
  api.get<OnboardingOptions>('/onboarding/options', { signal });

export const getListingCount = (
  api: ApiClient,
  answers: OnboardingAnswers,
  options: OnboardingOptions | null,
  signal?: AbortSignal,
) =>
  api.get<ListingCount>('/listings/count', {
    query: toQuery(answers, options),
    signal,
  });

export const getMatches = (
  api: ApiClient,
  answers: OnboardingAnswers,
  options: OnboardingOptions | null,
  limit = 3,
) =>
  api.get<{ total: number; listings: MatchedListing[] }>('/listings/matches', {
    query: { ...toQuery(answers, options), limit },
  });

export const savePreferences = (api: ApiClient, preferences: Preferences) =>
  api.put<Preferences>('/users/me/preferences', {
    minBudget: preferences.minBudget,
    maxBudget: preferences.maxBudget,
    preferredAreas: preferences.preferredAreas ?? [],
    bedrooms: preferences.bedrooms ?? [],
    mustHaves: preferences.mustHaves ?? [],
  });
