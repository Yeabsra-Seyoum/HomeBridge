// 0 = studio, 4 = 4 or more bedrooms.
export type BedroomOption = 0 | 1 | 2 | 3 | 4;

// Mirrors RecommendationQueryDto in the backend recommendations module.
// The onboarding quiz added the fields below maxBudget; they are optional, so
// the For You page keeps working with the first three.
export type Preferences = {
  preferredArea?: string;
  propertyType?: string;
  maxBudget?: number;
  minBudget?: number;
  preferredAreas?: string[];
  bedrooms?: BedroomOption[];
  mustHaves?: string[];
};

export type ListingMatch = {
  // 0 to 100: share of the buyer's preferences this listing meets.
  score: number;
  reasons: string[];
};
