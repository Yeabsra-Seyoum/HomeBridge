import type { Metadata } from 'next';
import PreferencesEditor from '@/features/recommendations/components/PreferencesEditor';
import { getSavedPreferences } from '@/features/recommendations/api/preferences';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Home preferences | HomeBridge',
};
// Loads the buyer's saved preferences from GET /users/me/preferences and
// hands them to the editor.
export default async function PreferencesPage() {
  const preferences = await getSavedPreferences();
  return <PreferencesEditor initial={preferences} />;
}
