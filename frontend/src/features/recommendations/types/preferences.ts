// Mirrors RecommendationQueryDto in the backend recommendations module.
export type Preferences = {
  preferredArea?: string;
  propertyType?: string;
  maxBudget?: number;
};

export type ListingMatch = {
  // 0 to 100: share of the buyer's preferences this listing meets.
  score: number;
  reasons: string[];
};
