// Server-side loader for the buyer's saved preferences
// (GET /users/me/preferences) used by the /preferences editor page. The
// mutation itself lives in ./actions ('use server').
import type { BackendPreferences } from '@/types/backend';
import { getServerToken, serverGet } from '@/lib/server/api';

export type PreferencesPageData = {
  budgetMin: number | null;
  budgetMax: number | null;
  locations: string[];
  bedrooms: number | null;
};

export async function getSavedPreferences(): Promise<PreferencesPageData | null> {
  const token = await getServerToken();
  if (!token) return null;
  const data = await serverGet<BackendPreferences>(
    'users/me/preferences',
    undefined,
    token,
  );
  if (!data) return null;
  return {
    budgetMin: data.budgetMin !== null ? Number(data.budgetMin) : null,
    budgetMax: data.budgetMax !== null ? Number(data.budgetMax) : null,
    locations: data.locations ?? [],
    bedrooms: data.bedrooms,
  };
}
