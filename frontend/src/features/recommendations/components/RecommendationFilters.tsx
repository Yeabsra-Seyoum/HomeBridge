import { AppSelect } from '@/components/Blocks/Selector/AppSelect';
import type { Preferences } from '../types/preferences';

export const BUDGET_OPTIONS = [4_000_000, 6_000_000, 8_000_000, 10_000_000, 15_000_000, 25_000_000];
function formatBudget(amount: number) { return `Up to ETB ${amount / 1_000_000}M`; }

export default function RecommendationFilters({
  areas, propertyTypes, preferences, hydrated, onChange, onClear,
}: {
  areas: string[];
  propertyTypes: string[];
  preferences: Preferences;
  hydrated: boolean;
  onChange: (change: Partial<Preferences>) => void;
  onClear: () => void;
}) {
  return <form aria-label="Filter recommendations" className="card mb-5 border border-base-content/10 bg-base-100" onSubmit={(event) => event.preventDefault()}>
    <div className="card-body grid gap-x-4 gap-y-2 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
      <AppSelect label="Area" block value={preferences.preferredArea ?? ''} disabled={!hydrated} onChange={(event) => onChange({ preferredArea: event.target.value || undefined })}>
        <option value="">Any area</option>{areas.map((area) => <option key={area} value={area}>{area}</option>)}
      </AppSelect>
      <AppSelect label="Home type" block value={preferences.propertyType ?? ''} disabled={!hydrated} onChange={(event) => onChange({ propertyType: event.target.value || undefined })}>
        <option value="">Any type</option>{propertyTypes.map((type) => <option key={type} value={type}>{type}</option>)}
      </AppSelect>
      <AppSelect label="Max budget" block value={preferences.maxBudget ?? ''} disabled={!hydrated} onChange={(event) => onChange({ maxBudget: Number(event.target.value) || undefined })}>
        <option value="">Any budget</option>{BUDGET_OPTIONS.map((amount) => <option key={amount} value={amount}>{formatBudget(amount)}</option>)}
      </AppSelect>
      <button type="button" className="btn btn-ghost rounded-lg sm:justify-self-start lg:mb-1" disabled={!hydrated || !Object.values(preferences).some(Boolean)} onClick={onClear}>Clear</button>
    </div>
  </form>;
}
