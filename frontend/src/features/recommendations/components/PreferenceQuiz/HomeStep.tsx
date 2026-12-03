import { Check } from 'lucide-react';
import type { BedroomOption } from '../../types/preferences';
import type { OnboardingOptions } from '../../api/onboarding';
import { FallbackIcon, MUST_HAVE_ICONS } from './must-have-icons';

// Step 3: bedrooms (multi-select) and must-haves. Must-haves rank homes
// higher; homes without them still show.
export function HomeStep({
  options,
  bedrooms,
  mustHaves,
  onBedroomsChange,
  onMustHavesChange,
}: {
  options: OnboardingOptions;
  bedrooms: BedroomOption[];
  mustHaves: string[];
  onBedroomsChange: (value: BedroomOption[]) => void;
  onMustHavesChange: (value: string[]) => void;
}) {
  const toggle = <T,>(list: T[], item: T) =>
    list.includes(item)
      ? list.filter((value) => value !== item)
      : [...list, item];

  return (
    <div className="grid gap-7">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Bedrooms</legend>
        <div
          className="inline-flex flex-wrap gap-1 rounded-xl bg-base-200 p-1"
          role="group"
          aria-label="Bedrooms"
        >
          {options.bedrooms.map((option) => {
            const selected = bedrooms.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onBedroomsChange(toggle(bedrooms, option.value))}
                className={`h-9 min-w-14 rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                  selected
                    ? 'bg-base-100 text-primary shadow-sm ring-1 ring-primary/30'
                    : 'text-base-content/65 hover:text-base-content'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Must-haves</legend>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {options.mustHaves.map((option) => {
            const selected = mustHaves.includes(option.id);
            const Icon = MUST_HAVE_ICONS[option.icon] ?? FallbackIcon;
            return (
              <label
                key={option.id}
                className={`relative flex min-h-[84px] cursor-pointer flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors focus-within:ring-4 focus-within:ring-primary/15 ${
                  selected
                    ? 'border-primary bg-primary/6 text-primary'
                    : 'border-base-300 text-base-content hover:border-primary/40'
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={selected}
                  onChange={() =>
                    onMustHavesChange(toggle(mustHaves, option.id))
                  }
                />
                <Icon size={22} aria-hidden />
                <span className="text-sm font-medium">{option.label}</span>
                {selected && (
                  <span className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-md bg-primary text-primary-content">
                    <Check size={13} strokeWidth={3} aria-hidden />
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
