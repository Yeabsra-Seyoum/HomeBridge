'use client';

import { Check, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { OnboardingOptions } from '../../api/onboarding';
import { formatHomes } from './format';

// Step 2: up to 5 neighbourhoods. Each chip shows how many verified homes in
// the buyer's budget that area has.
export function AreasStep({
  options,
  value,
  byArea,
  count,
  onChange,
}: {
  options: OnboardingOptions;
  value: string[];
  byArea: Record<string, number> | null;
  count: number | null;
  onChange: (areas: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const full = value.length >= options.maxAreas;
  const visible = options.areas.filter((area) =>
    area.toLowerCase().includes(query.trim().toLowerCase()),
  );

  function toggle(area: string) {
    if (value.includes(area)) onChange(value.filter((item) => item !== area));
    else if (!full) onChange([...value, area]);
  }

  return (
    <div className="grid gap-4">
      <label className="input h-11 w-full gap-2 rounded-[11px] border-base-300 focus-within:border-primary focus-within:outline-none focus-within:ring-4 focus-within:ring-primary/15">
        <Search size={16} className="text-base-content/45" aria-hidden />
        <span className="sr-only">Search a neighbourhood</span>
        <input
          type="search"
          className="grow"
          placeholder="Search a neighbourhood…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Neighbourhoods"
      >
        {visible.map((area) => {
          const selected = value.includes(area);
          const disabled = full && !selected;
          return (
            <button
              key={area}
              type="button"
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => toggle(area)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                selected
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-base-300 text-base-content hover:border-primary/40'
              } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
            >
              {selected && <Check size={14} strokeWidth={2.5} aria-hidden />}
              {area}
              {byArea && (
                <span
                  className={
                    selected ? 'text-primary/70' : 'text-base-content/45'
                  }
                >
                  {byArea[area] ?? 0}
                </span>
              )}
            </button>
          );
        })}
        {visible.length === 0 && (
          <p className="text-sm text-base-content/60">
            No neighbourhood matches &ldquo;{query}&rdquo;.
          </p>
        )}
      </div>

      {full && (
        <p className="text-[13px] text-base-content/60">
          You&apos;ve picked {options.maxAreas} areas. Remove one to choose
          another.
        </p>
      )}

      {value.length > 0 && (
        <p
          className="flex items-center gap-2 rounded-xl bg-primary/8 px-4 py-3 text-sm text-base-content/80"
          aria-live="polite"
        >
          <Sparkles size={16} className="shrink-0 text-primary" aria-hidden />
          <span>
            <strong className="font-semibold text-base-content">
              {value.length} selected
              {count !== null &&
                ` · ${formatHomes(count).replace('verified ', '')} match so far.`}
            </strong>{' '}
            Add more areas to widen your feed.
          </span>
        </p>
      )}
    </div>
  );
}
