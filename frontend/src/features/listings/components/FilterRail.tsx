'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Chip } from '@/components/Blocks/Chip';
import { FINISHING_LEVELS, PROPERTY_TYPES } from '../types/options';
import type { ListingQueryDto } from '../types/query';
import type { ListingsPage } from '../api/listings';

interface FilterRailProps {
  query: ListingQueryDto;
  facets?: ListingsPage['facets'];
  onChange: (patch: Partial<ListingQueryDto>) => void;
}

const BED_OPTIONS    = [
  { label: 'Studio', value: 0 },
  { label: '1+',     value: 1 },
  { label: '2+',     value: 2 },
  { label: '3+',     value: 3 },
  { label: '4+',     value: 4 },
];

export function FilterRail({ query, facets, onChange }: FilterRailProps) {
  const [showAllNeighbourhoods, setShowAllNeighbourhoods] = useState(false);
  const neighbourhoods = facets?.neighbourhoods ?? [];
  const visibleNbs = showAllNeighbourhoods
    ? neighbourhoods
    : neighbourhoods.slice(0, 6);

  return (
    <aside className="flex flex-col gap-6">
      {/* ── Looking to ── */}
      <section>
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-base-content/50">
          Looking to
        </p>
        <div className="flex gap-2">
          {(['buy', 'rent'] as const).map((t) => (
            <Chip
              key={t}
              label={t === 'buy' ? 'Buy' : 'Rent'}
              selected={query.type === t}
              onClick={() => onChange({ type: t })}
            />
          ))}
        </div>
      </section>

      {/* ── Price range ── */}
      <section>
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-base-content/50">
          {query.type === 'rent' ? 'Monthly rent (ETB)' : 'Sale price (ETB)'}
        </p>
        <RangeInputs
          name="price"
          min={query.min}
          max={query.max}
          onMin={(min) => onChange({ min })}
          onMax={(max) => onChange({ max })}
        />
      </section>

      {/* ── Size ── */}
      <section>
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-base-content/50">
          Size (m²)
        </p>
        <RangeInputs
          name="size"
          min={query.smin}
          max={query.smax}
          onMin={(smin) => onChange({ smin })}
          onMax={(smax) => onChange({ smax })}
        />
      </section>

      {/* ── Bedrooms ── */}
      <section>
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-base-content/50">
          Bedrooms
        </p>
        <div className="flex flex-wrap gap-2">
          {BED_OPTIONS.map(({ label, value }) => (
            <Chip
              key={value}
              label={label}
              selected={query.beds === value}
              onClick={() =>
                onChange({ beds: query.beds === value ? undefined : value })
              }
            />
          ))}
        </div>
      </section>

      {/* ── Neighbourhood ── */}
      <section>
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-base-content/50">
          Neighbourhood
        </p>
        <div className="flex flex-col gap-1.5">
          {visibleNbs.map(({ name, count }) => (
            <label key={name} className="flex cursor-pointer items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={query.area === name}
                  onChange={() =>
                    onChange({ area: query.area === name ? undefined : name })
                  }
                  className="checkbox checkbox-primary checkbox-sm rounded"
                />
                {name}
              </span>
              <span className="text-xs text-base-content/40">{count}</span>
            </label>
          ))}
        </div>
        {neighbourhoods.length > 6 && (
          <button
            type="button"
            onClick={() => setShowAllNeighbourhoods((s) => !s)}
            className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            {showAllNeighbourhoods ? (
              <><ChevronUp size={13} />Show less</>
            ) : (
              <><ChevronDown size={13} />Show {neighbourhoods.length - 6} more</>
            )}
          </button>
        )}
      </section>

      {/* ── Property type ── */}
      <section>
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-base-content/50">
          Property type
        </p>
        <div className="flex flex-wrap gap-2">
          {PROPERTY_TYPES.map(({ value, label }) => (
            <Chip
              key={value}
              label={label}
              selected={query.ptype === value}
              onClick={() =>
                onChange({ ptype: query.ptype === value ? undefined : value })
              }
              size="sm"
            />
          ))}
        </div>
      </section>

      {/* ── Finishing level ── */}
      <section>
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-base-content/50">
          Finishing level
        </p>
        <div className="flex flex-wrap gap-2">
          {FINISHING_LEVELS.map(({ value, label }) => (
            <Chip
              key={value}
              label={label}
              selected={query.finish === value}
              onClick={() =>
                onChange({ finish: query.finish === value ? undefined : value })
              }
              size="sm"
            />
          ))}
        </div>
      </section>
    </aside>
  );
}

function RangeInputs({
  name,
  min,
  max,
  onMin,
  onMax,
}: {
  name: string;
  min?: number;
  max?: number;
  onMin: (value?: number) => void;
  onMax: (value?: number) => void;
}) {
  const invalid = min !== undefined && max !== undefined && min > max;
  return (
    <>
      <div className="flex items-center gap-2">
        <NumberInput label={`Minimum ${name}`} placeholder="Min" value={min} invalid={invalid} onChange={onMin} />
        <span className="shrink-0 text-xs text-base-content/40">–</span>
        <NumberInput label={`Maximum ${name}`} placeholder="Max" value={max} invalid={invalid} onChange={onMax} />
      </div>
      {invalid && (
        <p role="alert" className="mt-1.5 text-xs text-error">
          The minimum {name} can&apos;t be more than the maximum.
        </p>
      )}
    </>
  );
}

// Keeps what is being typed, and follows the URL when the filter is cleared
// or changed elsewhere.
function NumberInput({
  label,
  placeholder,
  value,
  invalid,
  onChange,
}: {
  label: string;
  placeholder: string;
  value?: number;
  invalid: boolean;
  onChange: (value?: number) => void;
}) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  const [applied, setApplied] = useState(value);
  if (applied !== value) {
    setApplied(value);
    const typed = text === '' ? undefined : Number(text);
    if (typed !== value) setText(value === undefined ? '' : String(value));
  }
  return (
    <input
      type="number"
      min={0}
      placeholder={placeholder}
      aria-label={label}
      aria-invalid={invalid || undefined}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onChange(event.target.value ? Number(event.target.value) : undefined);
      }}
      className={`input input-bordered h-9 w-full rounded-lg border bg-base-100 px-3 text-sm focus:outline-none ${
        invalid ? 'border-error' : 'border-base-content/15 focus:border-primary'
      }`}
    />
  );
}
