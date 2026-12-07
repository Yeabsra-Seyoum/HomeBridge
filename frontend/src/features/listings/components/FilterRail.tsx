'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Chip } from '@/components/Blocks/Chip';
import type { ListingQueryDto } from '../types/query';
import type { ListingsPage } from '../api/listings';

interface FilterRailProps {
  query: ListingQueryDto;
  facets: ListingsPage['facets'];
  onChange: (patch: Partial<ListingQueryDto>) => void;
}

const PROPERTY_TYPES = ['Apartment', 'Villa', 'Studio', 'Office', 'Land'];
const BED_OPTIONS    = [
  { label: 'Studio', value: 0 },
  { label: '1+',     value: 1 },
  { label: '2+',     value: 2 },
  { label: '3+',     value: 3 },
  { label: '4+',     value: 4 },
];

export function FilterRail({ query, facets, onChange }: FilterRailProps) {
  const [showAllNeighbourhoods, setShowAllNeighbourhoods] = useState(false);
  const visibleNbs = showAllNeighbourhoods
    ? facets.neighbourhoods
    : facets.neighbourhoods.slice(0, 6);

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
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            aria-label="Minimum price"
            defaultValue={query.min ?? ''}
            onChange={(e) => onChange({ min: e.target.value ? Number(e.target.value) : undefined })}
            className="input input-bordered h-9 w-full rounded-lg border border-base-content/15 bg-base-100 px-3 text-sm focus:border-primary focus:outline-none"
          />
          <span className="shrink-0 text-xs text-base-content/40">–</span>
          <input
            type="number"
            placeholder="Max"
            aria-label="Maximum price"
            defaultValue={query.max ?? ''}
            onChange={(e) => onChange({ max: e.target.value ? Number(e.target.value) : undefined })}
            className="input input-bordered h-9 w-full rounded-lg border border-base-content/15 bg-base-100 px-3 text-sm focus:border-primary focus:outline-none"
          />
        </div>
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
        {facets.neighbourhoods.length > 6 && (
          <button
            type="button"
            onClick={() => setShowAllNeighbourhoods((s) => !s)}
            className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            {showAllNeighbourhoods ? (
              <><ChevronUp size={13} />Show less</>
            ) : (
              <><ChevronDown size={13} />Show {facets.neighbourhoods.length - 6} more</>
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
          {PROPERTY_TYPES.map((pt) => {
            const count = facets.propertyTypes.find((f) => f.name === pt)?.count ?? 0;
            return (
              <Chip
                key={pt}
                label={pt}
                count={count || undefined}
                selected={query.ptype === pt}
                onClick={() =>
                  onChange({ ptype: query.ptype === pt ? undefined : pt })
                }
                size="sm"
              />
            );
          })}
        </div>
      </section>
    </aside>
  );
}
