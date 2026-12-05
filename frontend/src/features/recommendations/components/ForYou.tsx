'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ListingCard from '@/features/listings/components/ListingCard';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import PreferenceOnboarding from './PreferenceOnboarding';
import { RecommendationGreeting, RecommendationSearch } from './RecommendationHeader';
import RecommendationSidebar from './RecommendationSidebar';
import RecommendationFilters, { BUDGET_OPTIONS } from './RecommendationFilters';
import type { ListingCardData } from '@/features/listings/types/listing';
import { hasPreferences, rankListings } from '../lib/match';
import { clearPreferences, setPreferences, useHasHydrated, usePreferences } from '../lib/preferences-store';
import { useDiscoveryTab, useRecentlyViewed } from '../lib/discovery-store';
import type { Preferences } from '../types/preferences';

const TABS = [['matches', 'Best matches'], ['newest', 'Newest'], ['price-drops', 'Price drops'], ['recent', 'Recently viewed']] as const;
function uniqueSorted(values: string[]) { return [...new Set(values)].sort((a, b) => a.localeCompare(b)); }

export default function ForYou({ listings }: { listings: ListingCardData[] }) {
  const hydrated = useHasHydrated();
  const savedPreferences = usePreferences();
  const [tab, setTab] = useDiscoveryTab();
  const recentIds = useRecentlyViewed();
  const [query, setQuery] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [firstVisit, setFirstVisit] = useState(false);
  useEffect(() => {
    const key = 'homebridge:recommendations-visited';
    setFirstVisit(!localStorage.getItem(key));
    localStorage.setItem(key, '1');
  }, []);
  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileSidebarOpen(false);
    };
    const closeOnDesktop = () => {
      if (window.innerWidth >= 768) setMobileSidebarOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', closeOnDesktop);
    };
  }, [mobileSidebarOpen]);
  const areas = uniqueSorted(listings.map((item) => item.address));
  const propertyTypes = uniqueSorted(listings.map((item) => item.propertyType));
  const preferences: Preferences = {
    preferredArea: areas.find((area) => area === savedPreferences.preferredArea),
    propertyType: propertyTypes.find((type) => type === savedPreferences.propertyType),
    maxBudget: BUDGET_OPTIONS.find((amount) => amount === savedPreferences.maxBudget),
  };
  const personalised = hasPreferences(preferences);
  const ranked = rankListings(listings, preferences);
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return ranked.filter(({ listing }) => !needle || `${listing.title} ${listing.address} ${listing.city} ${listing.propertyType}`.toLocaleLowerCase().includes(needle));
  }, [ranked, query]);
  let visible = filtered;
  if (tab === 'recent') visible = filtered.filter(({ listing }) => recentIds.includes(listing.id)).sort((a, b) => recentIds.indexOf(a.listing.id) - recentIds.indexOf(b.listing.id));
  if (tab === 'matches') visible = [...filtered].sort((a, b) => b.match.score - a.match.score || a.listing.price - b.listing.price);
  // Candidate records currently have no verified date or previous-price fields.
  // Keep these tabs honest until those fields are returned by the listings API.
  const unavailableTab = tab === 'newest' || tab === 'price-drops';
  function update(change: Partial<Preferences>) { setPreferences({ ...preferences, ...change }); }

  return (
    <main className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8 max-[520px]:w-[calc(100%-20px)] max-[520px]:py-5">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
      <RecommendationGreeting firstVisit={firstVisit} personalised={personalised} sidebarOpen={mobileSidebarOpen} onOpenSidebar={() => setMobileSidebarOpen(true)} />
      {!personalised ? (
        <PreferenceOnboarding />
      ) : (
        <>
          <header>
            <h1 className="sr-only">Homes picked for you</h1>
          </header>
          <div className="mt-4 flex min-h-8 flex-wrap items-center gap-2" aria-label="Active filters">
            {preferences.preferredArea && <FilterChip>{preferences.preferredArea}</FilterChip>}
            {preferences.propertyType && <FilterChip>{preferences.propertyType}</FilterChip>}
            {preferences.maxBudget && <FilterChip>Up to ETB {preferences.maxBudget.toLocaleString()}</FilterChip>}
            {!preferences.preferredArea && !preferences.propertyType && !preferences.maxBudget && <span className="text-xs text-base-content/55">No active filters</span>}
            <Link href="/preferences" className="ml-auto text-xs font-semibold text-primary hover:underline">Edit preferences</Link>
          </div>
        </>
      )}

      <RecommendationFilters areas={areas} propertyTypes={propertyTypes} preferences={preferences} hydrated={hydrated} onChange={update} onClear={clearPreferences} />

      <nav aria-label="Property discovery" className="mt-6 flex gap-5 overflow-x-auto border-b border-base-content/10">
        {TABS.map(([id, label]) => <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} className={`shrink-0 border-b-2 px-1 pb-3 text-sm font-semibold ${tab === id ? 'border-primary text-base-content' : 'border-transparent text-base-content/60 hover:text-base-content'}`}>{label}</button>)}
      </nav>
      {!hydrated ? <CardGridSkeleton /> : unavailableTab ? (
        <AppEmptyState title={tab === 'newest' ? 'Verified dates are not available yet' : 'No price change history yet'} description="We’ll show this collection when listing history is available." className="mt-8 rounded-xl border border-dashed border-base-content/20 bg-base-200/50" />
      ) : visible.length ? (
        <section className="mt-5 grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label={TABS.find(([id]) => id === tab)?.[1]}>
          {visible.map(({ listing, match }) => <ListingCard key={listing.id} listing={listing} match={personalised ? match : undefined} />)}
        </section>
      ) : (
        <AppEmptyState title={tab === 'recent' ? 'No recently viewed homes' : query ? 'No homes found' : 'No homes match these filters'} description={tab === 'recent' ? 'Open a home’s details and it will appear here for your next visit.' : 'Try a different search or clear your preferences to see more verified homes.'} action={personalised ? <button type="button" className="btn btn-outline btn-sm rounded-lg" onClick={() => { setQuery(''); clearPreferences(); setTab('matches'); }}>Clear filters</button> : undefined} className="mt-8 rounded-xl border border-dashed border-base-content/20 bg-base-200/50" />
      )}
      </div>
      <RecommendationSidebar preferences={preferences} mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} />
      </div>
    </main>
  );
}

function FilterChip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-primary/35 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">{children}</span>;
}
function CardGridSkeleton() {
  return <div aria-label="Loading homes" className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((key) => <div key={key} aria-hidden="true" className="skeleton h-[440px] rounded-xl" />)}</div>;
}
