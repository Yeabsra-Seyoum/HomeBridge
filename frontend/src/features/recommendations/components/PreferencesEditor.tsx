'use client';
// Edits the signed-in buyer's saved preferences (PUT /users/me/preferences).
// Budget range, up to five neighbourhoods and a bedroom count; saving also
// refreshes the client-side preference store the For You page reads.
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppSelect } from '@/components/Blocks/Selector';
import { useToast } from '@/components/Blocks/ToastNotification';
import { saveBuyerPreferences } from '../api/actions';
import type { PreferencesPageData } from '../api/preferences';
import { setPreferences } from '../lib/preferences-store';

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
const BEDROOM_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '0', label: 'Studio' },
  { value: '1', label: '1 bedroom' },
  { value: '2', label: '2 bedrooms' },
  { value: '3', label: '3 bedrooms' },
  { value: '4', label: '4+ bedrooms' },
];

export default function PreferencesEditor({
  initial,
}: {
  initial: PreferencesPageData | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [budgetMin, setBudgetMin] = useState(
    initial?.budgetMin ? String(initial.budgetMin) : '',
  );
  const [budgetMax, setBudgetMax] = useState(
    initial?.budgetMax ? String(initial.budgetMax) : '',
  );
  const [locations, setLocations] = useState<string[]>(
    initial?.locations ?? [],
  );
  const [bedrooms, setBedrooms] = useState(
    initial?.bedrooms === null || initial?.bedrooms === undefined
      ? ''
      : String(initial.bedrooms),
  );
  const [saving, setSaving] = useState(false);

  function toggleArea(area: string) {
    setLocations((current) =>
      current.includes(area)
        ? current.filter((item) => item !== area)
        : current.length >= 5
          ? current
          : [...current, area],
    );
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const min = Number(budgetMin);
    const max = Number(budgetMax);
    if (budgetMin && (!Number.isFinite(min) || min < 0)) {
      showToast('Enter a valid minimum budget.', 'error');
      return;
    }
    if (budgetMax && (!Number.isFinite(max) || max <= 0)) {
      showToast('Enter a valid maximum budget.', 'error');
      return;
    }
    if (budgetMin && budgetMax && min > max) {
      showToast('The minimum budget cannot exceed the maximum.', 'error');
      return;
    }
    setSaving(true);
    const result = await saveBuyerPreferences({
      budgetMin: budgetMin ? min : undefined,
      budgetMax: budgetMax ? max : undefined,
      locations,
      bedrooms: bedrooms === '' ? null : Number(bedrooms),
    });
    setSaving(false);
    if (!result.ok) {
      showToast(result.message, 'error');
      return;
    }
    setPreferences({
      minBudget: budgetMin ? min : undefined,
      maxBudget: budgetMax ? max : undefined,
      preferredArea: locations[0],
      preferredAreas: locations,
    });
    showToast('Preferences saved.', 'success');
    router.refresh();
  }

  return (
    <main className="mx-auto w-[calc(100%-32px)] max-w-[900px] py-8 max-[520px]:w-[calc(100%-20px)]">
      <h1 className="text-[clamp(22px,3vw,30px)] font-extrabold tracking-tight">
        Home preferences
      </h1>
      <p className="mt-1 mb-6 text-sm text-base-content/60">
        These preferences drive your For You page. Agents never see them.
      </p>
      <form onSubmit={save} className="grid gap-5">
        <AppBox bordered radius="xl" padding={6} className="border-base-content/10 shadow-xs">
          <h2 className="text-base font-bold">Budget</h2>
          <p className="mt-1 text-xs text-base-content/60">
            Prices are in ETB. Leave a field empty for no limit on that side.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <AppInput
              label="Minimum budget"
              size="md"
              type="number"
              value={budgetMin}
              onChange={(event) => setBudgetMin(event.target.value)}
              placeholder="5,000,000"
            />
            <AppInput
              label="Maximum budget"
              size="md"
              type="number"
              value={budgetMax}
              onChange={(event) => setBudgetMax(event.target.value)}
              placeholder="20,000,000"
            />
          </div>
        </AppBox>
        <AppBox bordered radius="xl" padding={6} className="border-base-content/10 shadow-xs">
          <h2 className="text-base font-bold">Neighbourhoods</h2>
          <p className="mt-1 text-xs text-base-content/60">
            Pick up to 5 areas. Homes in these areas rank highest for you.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {AREAS.map((area) => {
              const selected = locations.includes(area);
              return (
                <button
                  key={area}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleArea(area)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-base-content/15 text-base-content/70 hover:border-primary/40'
                  }`}
                >
                  {area}
                </button>
              );
            })}
          </div>
        </AppBox>
        <AppBox bordered radius="xl" padding={6} className="border-base-content/10 shadow-xs">
          <h2 className="text-base font-bold">Bedrooms</h2>
          <p className="mt-1 text-xs text-base-content/60">
            Homes with fewer bedrooms still appear, just ranked lower.
          </p>
          <div className="mt-4 max-w-xs">
            <AppSelect
              size="md"
              value={bedrooms}
              options={BEDROOM_OPTIONS}
              onChange={(event) => setBedrooms(event.target.value)}
              aria-label="Bedrooms"
            />
          </div>
        </AppBox>
        <div className="flex justify-end">
          <AppButton variant="primary" size="md" disabled={saving}>
            {saving ? 'Saving…' : 'Save preferences'}
          </AppButton>
        </div>
      </form>
    </main>
  );
}
