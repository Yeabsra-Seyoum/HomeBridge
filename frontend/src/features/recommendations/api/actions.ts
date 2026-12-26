'use server';
// The buyer's preferences (PUT /users/me/preferences) and relevance ratings
// (POST /recommendations/:id/rating).
import { backendFetch } from '@/features/auth/server/backend';
import { getServerToken } from '@/lib/server/api';
import type { BackendPreferences } from '@/types/backend';

export type SavePreferencesInput = {
  // null clears a value.
  budgetMin: number | null;
  budgetMax: number | null;
  locations: string[];
  propertyTypes: string[];
  bedrooms: number | null;
  sizeMin: number | null;
  sizeMax: number | null;
};

export type SavePreferencesResult =
  | { ok: true }
  | { ok: false; message: string };

export async function saveBuyerPreferences(
  input: SavePreferencesInput,
): Promise<SavePreferencesResult> {
  const token = await getServerToken();
  if (!token) {
    return { ok: false, message: 'Your session ended. Sign in and try again.' };
  }
  const result = await backendFetch<BackendPreferences>(
    'users/me/preferences',
    {
      method: 'PUT',
      token,
      body: input,
    },
  );
  if (result.ok) return { ok: true };
  if (result.status === 0) return { ok: false, message: result.message };
  return {
    ok: false,
    message: result.details?.[0] ?? 'We could not save your preferences.',
  };
}

export async function rateRecommendation(
  listingId: string,
  relevant: boolean,
): Promise<SavePreferencesResult> {
  const token = await getServerToken();
  const result = await backendFetch(
    `recommendations/${encodeURIComponent(listingId)}/rating`,
    { method: 'POST', token: token ?? undefined, body: { relevant } },
  );
  if (result.ok) return { ok: true };
  return {
    ok: false,
    message:
      result.status === 0
        ? result.message
        : 'We could not save your rating. Try again.',
  };
}
