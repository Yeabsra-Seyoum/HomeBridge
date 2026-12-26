'use client';

import { useState, type FormEvent } from 'react';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppSelect } from '@/components/Blocks/Selector/AppSelect';
import { useToast } from '@/components/Blocks/ToastNotification';
import { useHasHydrated } from '@/features/recommendations/lib/preferences-store';

const STORAGE_KEY = 'homebridge:home-preferences';
const AREAS = ['Bole', 'CMC', 'Old Airport', 'Kazanchis', 'Sarbet', 'Ayat', 'Summit', 'Lebu'];
const BEDROOMS = ['Studio', '1', '2', '3', '4+'];
const AMENITIES = ['Parking', 'Furnished', 'Water tank', 'Generator', 'Elevator', 'Pet friendly'];
type HomePreferences = {
  intent: 'Buy';
  minBudget: string;
  maxBudget: string;
  areas: string[];
  bedrooms: string[];
  mustHaves: string[];
};
const EMPTY: HomePreferences = { intent: 'Buy', minBudget: '', maxBudget: '', areas: [], bedrooms: [], mustHaves: [] };

function readSaved(): HomePreferences {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!value || typeof value !== 'object') return EMPTY;
    const data = value as Partial<HomePreferences>;
    return {
      intent: 'Buy',
      minBudget: typeof data.minBudget === 'string' ? data.minBudget : '',
      maxBudget: typeof data.maxBudget === 'string' ? data.maxBudget : '',
      areas: Array.isArray(data.areas) ? data.areas.filter((area): area is string => AREAS.includes(area)) : [],
      bedrooms: Array.isArray(data.bedrooms) ? data.bedrooms.filter((bed): bed is string => BEDROOMS.includes(bed)) : [],
      mustHaves: Array.isArray(data.mustHaves) ? data.mustHaves.filter((item): item is string => AMENITIES.includes(item)) : [],
    };
  } catch { return EMPTY; }
}

// The server renders an empty form; after hydration it remounts with the
// preferences saved on this device.
export default function HomePreferencesPanel() {
  const hydrated = useHasHydrated();
  return <HomePreferencesForm key={hydrated ? 'saved' : 'empty'} initial={hydrated ? readSaved() : EMPTY} loaded={hydrated} />;
}

function HomePreferencesForm({ initial, loaded }: { initial: HomePreferences; loaded: boolean }) {
  const [form, setForm] = useState<HomePreferences>(initial);
  const [areaToAdd, setAreaToAdd] = useState('');
  const { showToast } = useToast();

  function toggle(key: 'bedrooms' | 'mustHaves', value: string) {
    setForm((current) => ({ ...current, [key]: current[key].includes(value) ? current[key].filter((item) => item !== value) : [...current[key], value] }));
  }
  function addArea() {
    if (areaToAdd && !form.areas.includes(areaToAdd)) setForm((current) => ({ ...current, areas: [...current.areas, areaToAdd] }));
    setAreaToAdd('');
  }
  function cancel() { setForm(readSaved()); }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
      showToast('Home preferences saved on this device.', 'success');
    } catch { showToast('Could not save preferences on this device.', 'error'); }
  }

  const chipClass = (selected: boolean) => `rounded-full border px-3 py-1.5 text-xs transition-colors ${selected ? 'border-primary bg-primary/5 font-semibold text-primary' : 'border-base-content/15 bg-base-100 text-base-content/80 hover:border-primary/40'}`;
  return <AppBox bordered radius="xl" padding={6} className="min-h-[420px] max-w-[960px] border-base-content/10 shadow-sm">
    <h1 className="text-base font-bold text-base-content">Home preferences</h1>
    <p className="mt-1 text-sm text-base-content/60">Choose the areas, budget, and features you want to prioritize.</p>
    <form onSubmit={save} className="mt-5 space-y-5" aria-busy={!loaded}>
      <fieldset><legend className="mb-2 text-sm font-semibold">I want to</legend><div className="flex gap-2"><button type="button" aria-pressed="true" className={chipClass(true)}>Buy</button></div></fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <AppInput label="Min budget (ETB / month)" size="md" inputMode="numeric" value={form.minBudget} onChange={(event) => setForm((current) => ({ ...current, minBudget: event.target.value.replace(/[^\d]/g, '') }))} placeholder="Any minimum" />
        <AppInput label="Max budget (ETB / month)" size="md" inputMode="numeric" value={form.maxBudget} onChange={(event) => setForm((current) => ({ ...current, maxBudget: event.target.value.replace(/[^\d]/g, '') }))} placeholder="Any maximum" />
      </div>
      <fieldset><legend className="mb-2 text-sm font-semibold">Preferred areas</legend><div className="flex flex-wrap items-center gap-2">
        {form.areas.map((area) => <button key={area} type="button" onClick={() => setForm((current) => ({ ...current, areas: current.areas.filter((item) => item !== area) }))} className={chipClass(true)}>{area}<span aria-hidden="true" className="ml-1">×</span><span className="sr-only">Remove {area}</span></button>)}
        <div className="flex items-center gap-1.5"><AppSelect aria-label="Select an area to add" size="md" value={areaToAdd} onChange={(event) => setAreaToAdd(event.target.value)} className="!h-9 !min-h-0 !w-32 !rounded-full !py-0 !text-xs"><option value="">+ Add area</option>{AREAS.filter((area) => !form.areas.includes(area)).map((area) => <option key={area} value={area}>{area}</option>)}</AppSelect>{areaToAdd && <AppButton variant="secondary" size="md" onClick={addArea}>Add</AppButton>}</div>
      </div></fieldset>
      <fieldset><legend className="mb-2 text-sm font-semibold">Bedrooms</legend><div className="inline-flex overflow-hidden rounded-lg bg-base-200 p-1">{BEDROOMS.map((bed) => <button key={bed} type="button" aria-pressed={form.bedrooms.includes(bed)} onClick={() => toggle('bedrooms', bed)} className={`min-w-10 rounded-md px-3 py-2 text-xs ${form.bedrooms.includes(bed) ? 'bg-base-100 font-semibold text-base-content shadow-sm' : 'text-base-content/65 hover:text-base-content'}`}>{bed}</button>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-sm font-semibold">Must-haves</legend><div className="flex flex-wrap gap-2">{AMENITIES.map((amenity) => <button key={amenity} type="button" aria-pressed={form.mustHaves.includes(amenity)} onClick={() => toggle('mustHaves', amenity)} className={chipClass(form.mustHaves.includes(amenity))}>{amenity}</button>)}</div></fieldset>
      <div className="flex justify-end gap-2 border-t border-base-content/10 pt-4"><AppButton variant="secondary" size="md" onClick={cancel}>Cancel</AppButton><AppButton variant="primary" size="md">Save preferences</AppButton></div>
    </form>
  </AppBox>;
}
