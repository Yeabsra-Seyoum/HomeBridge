'use client';

import { AppInput } from '@/components/Blocks/Input/AppInput';
import { AppButton } from '@/components/Blocks/Button/AppButton';
import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import { useHasHydrated } from '../lib/preferences-store';

function timeGreeting(firstName?: string) {
  const hour = new Date().getHours();
  const period = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const name = firstName?.trim();
  return name ? `${period}, ${name}` : period;
}

export function RecommendationGreeting({ firstVisit, personalised, firstName, onOpenSidebar, sidebarOpen }: { firstVisit: boolean; personalised: boolean; firstName?: string; onOpenSidebar: () => void; sidebarOpen: boolean }) {
  // The time of day is only known in the browser.
  const hydrated = useHasHydrated();
  const greeting = firstVisit || !hydrated ? 'Welcome to HomeBridge' : timeGreeting(firstName);
  return <header className="mb-3">
    <h1 className="text-2xl font-extrabold tracking-tight max-[767px]:text-xl">
      <span className="max-[767px]:hidden">{greeting}</span>
      <button type="button" onPointerEnter={(event) => { if (event.pointerType === 'mouse') onOpenSidebar(); }} onClick={onOpenSidebar} aria-label={`${greeting}, Open your account`} aria-haspopup="dialog" aria-expanded={sidebarOpen} className="hidden min-h-10 items-center gap-1 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary max-[767px]:inline-flex">{greeting}<ChevronRight size={18} className="text-primary" /></button>
    </h1>
    <p className="mt-0.5 truncate text-sm text-base-content/65">{personalised ? 'Homes selected around your preferences.' : 'Browse verified homes or set preferences for better matches.'}</p>
  </header>;
}

export function RecommendationSearch({ value, onChange, onToggleFilters, filtersOpen }: { value: string; onChange: (value: string) => void; onToggleFilters: () => void; filtersOpen: boolean }) {
  return <form role="search" className="mb-4 flex gap-2" onSubmit={(event) => event.preventDefault()}>
    <AppInput block className="min-w-0 flex-1" aria-label="Search homes" placeholder="Search by neighbourhood, title or keyword…" value={value} onChange={(event) => onChange(event.target.value)} />
    <AppButton variant="primary" size="md" className="shrink-0 rounded-lg max-[767px]:hidden" aria-label="Search homes">Search</AppButton>
    <button type="button" aria-label="Toggle filters" aria-expanded={filtersOpen} onClick={onToggleFilters} className="hidden size-10 shrink-0 place-items-center rounded-lg border border-base-content/15 bg-base-100 text-base-content max-[767px]:grid"><SlidersHorizontal size={18} /></button>
  </form>;
}
