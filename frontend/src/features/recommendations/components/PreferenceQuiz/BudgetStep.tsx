import type { OnboardingOptions } from '../../api/onboarding';
import { formatHomes } from './format';

// Step 1: purchase budget. HomeBridge lists homes for sale only.
export function BudgetStep({
  options,
  value,
  count,
  onChange,
}: {
  options: OnboardingOptions;
  value?: string;
  count: number | null;
  onChange: (budgetId: string | undefined) => void;
}) {
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-3 text-sm font-semibold text-base-content">
        Your budget
      </legend>
      {options.budgets.map((budget) => {
        const selected = value === budget.id;
        return (
          <label
            key={budget.id}
            className={`flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-xl border px-4 py-3 transition-colors focus-within:ring-4 focus-within:ring-primary/15 ${
              selected
                ? 'border-primary bg-primary/6 ring-1 ring-primary'
                : 'border-base-300 hover:border-primary/40'
            }`}
          >
            <span className="grid gap-0.5">
              <span className="text-[15px] font-semibold">{budget.label}</span>
              {selected && count !== null && (
                <span
                  className="text-xs text-base-content/60"
                  aria-live="polite"
                >
                  {formatHomes(count)}
                </span>
              )}
            </span>
            <input
              type="radio"
              name="budget"
              className="radio radio-primary radio-sm"
              checked={selected}
              onChange={() => onChange(budget.id)}
              onClick={() => selected && onChange(undefined)}
            />
          </label>
        );
      })}
    </fieldset>
  );
}
