'use client';

import { Chip } from '@/components/Blocks/Chip';
import { formatETB } from '../utils/format';
import { finishingLabel, propertyTypeLabel } from '../types/options';
import type { ListingQueryDto } from '../types/query';

interface ActiveFiltersProps {
  query: ListingQueryDto;
  total: number;
  onChange: (patch: Partial<ListingQueryDto>) => void;
  onClearAll: () => void;
}

export function ActiveFilters({
  query,
  total,
  onChange,
  onClearAll,
}: ActiveFiltersProps) {
  const chips: Array<{ label: string; onRemove: () => void }> = [];

  if (query.type)
    chips.push({
      label: query.type === 'buy' ? 'For Sale' : 'For Rent',
      onRemove: () => onChange({ type: undefined }),
    });

  if (query.area)
    chips.push({
      label: query.area,
      onRemove: () => onChange({ area: undefined }),
    });

  if (query.beds !== undefined)
    chips.push({
      label: query.beds === 0 ? 'Studio' : `${query.beds}+ beds`,
      onRemove: () => onChange({ beds: undefined }),
    });

  if (query.min !== undefined)
    chips.push({
      label: `From ${formatETB(query.min)}`,
      onRemove: () => onChange({ min: undefined }),
    });

  if (query.max !== undefined)
    chips.push({
      label: `Up to ${formatETB(query.max)}`,
      onRemove: () => onChange({ max: undefined }),
    });

  if (query.ptype)
    chips.push({
      label: propertyTypeLabel(query.ptype),
      onRemove: () => onChange({ ptype: undefined }),
    });

  if (query.smin !== undefined)
    chips.push({
      label: `From ${query.smin} m²`,
      onRemove: () => onChange({ smin: undefined }),
    });

  if (query.smax !== undefined)
    chips.push({
      label: `Up to ${query.smax} m²`,
      onRemove: () => onChange({ smax: undefined }),
    });

  if (query.finish)
    chips.push({
      label: finishingLabel(query.finish),
      onRemove: () => onChange({ finish: undefined }),
    });

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-base-content/60">
        {total} result{total !== 1 ? 's' : ''}
      </span>
      {chips.map(({ label, onRemove }) => (
        <Chip
          key={label}
          label={label}
          selected
          onRemove={onRemove}
          size="sm"
        />
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-semibold text-primary hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}
