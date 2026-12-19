'use server';
// Saves the buyer's preference answers through PUT /users/me/preferences.
// Kept in a 'use server' module so the /preferences editor receives an action
// reference rather than bundling server-only code into the browser.
import { backendFetch } from '@/features/auth/server/backend';
import { getServerToken } from '@/lib/server/api';
import type { BackendPreferences } from '@/types/backend';

export type SavePreferencesInput = {
  budgetMin?: number;
  budgetMax?: number;
  locations?: string[];
  bedrooms?: number | null;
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
      body: {
        budgetMin: input.budgetMin,
        budgetMax: input.budgetMax,
        locations: input.locations ?? [],
        bedrooms: input.bedrooms ?? null,
      },
    },
  );
  if (result.ok) return { ok: true };
  if (result.status === 0) return { ok: false, message: result.message };
  return {
    ok: false,
    message: result.details?.[0] ?? 'We could not save your preferences.',
  };
}
