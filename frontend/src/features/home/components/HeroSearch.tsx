'use client';

import { Banknote, Building2, ChevronDown, MapPin, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { FormEvent, ReactNode } from 'react';

const propertyTypes = [
  { label: 'Any type', value: '' },
  { label: 'Apartment', value: 'apartment' },
  { label: 'Villa', value: 'villa' },
  { label: 'Studio', value: 'studio' },
];

const budgets = [
  { label: 'Any budget', value: '' },
  { label: 'Up to ETB 5M', value: '5000000' },
  { label: 'Up to ETB 10M', value: '10000000' },
  { label: 'Up to ETB 20M', value: '20000000' },
  { label: 'Up to ETB 40M', value: '40000000' },
];

// "Old Airport" becomes "old-airport", the same format the area tiles use.
function toSlug(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Builds /listings?area=bole&propertyType=apartment&maxPrice=10000000,
// leaving out the fields the visitor did not fill in.
function buildListingsUrl(form: FormData) {
  const params = new URLSearchParams();
  const area = toSlug(String(form.get('area') ?? ''));
  const propertyType = String(form.get('propertyType') ?? '');
  const maxPrice = String(form.get('maxPrice') ?? '');

  if (area) params.set('area', area);
  if (propertyType) params.set('propertyType', propertyType);
  if (maxPrice) params.set('maxPrice', maxPrice);

  const query = params.toString();
  return query ? `/listings?${query}` : '/listings';
}

function Field({
  label,
  icon,
  className = '',
  children,
}: {
  label: string;
  icon: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={`relative flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-xl px-4 py-2.5 text-left transition-colors focus-within:bg-base-200 hover:bg-base-200 ${className}`}
    >
      <span className="flex items-center gap-1.5 text-xs font-semibold text-base-content/60">
        <span aria-hidden="true" className="inline-flex">
          {icon}
        </span>
        {label}
      </span>
      {children}
    </label>
  );
}

const controlClasses =
  'w-full min-w-0 bg-transparent text-[15px] font-semibold text-base-content outline-none';

export default function HeroSearch() {
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(buildListingsUrl(new FormData(event.currentTarget)));
  }

  return (
    <form
      role="search"
      aria-label="Search homes"
      action="/listings"
      onSubmit={handleSubmit}
      className="grid grid-cols-2 gap-1 rounded-2xl bg-base-100 p-2 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.45)] md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center"
    >
      <Field
        label="Location"
        icon={<MapPin size={14} />}
        className="col-span-2 md:col-span-1"
      >
        <input
          name="area"
          type="text"
          autoComplete="off"
          placeholder="Bole, CMC, Sarbet..."
          className={`${controlClasses} placeholder:font-normal placeholder:text-base-content/45`}
        />
      </Field>

      <Field
        label="Property type"
        icon={<Building2 size={14} />}
        className="md:before:absolute md:before:top-3 md:before:bottom-3 md:before:-left-0.5 md:before:w-px md:before:bg-base-content/10"
      >
        <select
          name="propertyType"
          className={`${controlClasses} appearance-none pr-5`}
        >
          {propertyTypes.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          size={16}
          className="pointer-events-none absolute right-3 bottom-3.5 text-base-content/50"
        />
      </Field>

      <Field
        label="Budget"
        icon={<Banknote size={14} />}
        className="md:before:absolute md:before:top-3 md:before:bottom-3 md:before:-left-0.5 md:before:w-px md:before:bg-base-content/10"
      >
        <select
          name="maxPrice"
          className={`${controlClasses} appearance-none pr-5`}
        >
          {budgets.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          size={16}
          className="pointer-events-none absolute right-3 bottom-3.5 text-base-content/50"
        />
      </Field>

      {/* AppButton always renders type="button", so a plain DaisyUI button submits the form. */}
      <button
        type="submit"
        className="btn btn-primary col-span-2 h-12 gap-2 rounded-xl border-primary px-6 text-[15px] hover:border-brand-700 md:col-span-1 md:h-14"
      >
        <Search aria-hidden="true" size={18} />
        Search
      </button>
    </form>
  );
}
