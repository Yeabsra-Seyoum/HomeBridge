'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Grid2X2, List } from 'lucide-react';
import ListingCard from '@/features/listings/components/ListingCard';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { AppModal } from '@/components/Blocks/Modals';
import PreferenceOnboarding from './PreferenceOnboarding';
import { RecommendationGreeting } from './RecommendationHeader';
import RecommendationSidebar, { RecommendationAccountPanel } from './RecommendationSidebar';
import RecommendationFilters, { BUDGET_OPTIONS } from './RecommendationFilters';
import { propertyTypeLabel } from '@/features/listings/types/options';
import type { RecommendationCardData } from '@/features/listings/api/mappers';
import type { PreferencesPageData } from '../api/preferences';
import { useHasHydrated } from '../lib/preferences-store';
import { useDiscoveryTab, useFirstVisit, useRecentlyViewed } from '../lib/discovery-store';
import type { Preferences } from '../types/preferences';
import RelevanceRating from './RelevanceRating';

const TABS = [['matches', 'Best matches'], ['newest', 'Newest'], ['recent', 'Recently viewed']] as const;
// SRS 3.2.8.5: below this number the page says that few homes matched.
const MIN_RECOMMENDATIONS = 5;
function uniqueSorted(values: string[]) { return [...new Set(values)].sort((a, b) => a.localeCompare(b)); }

function isSet(saved: PreferencesPageData | null) {
  return Boolean(saved && (saved.budgetMin || saved.budgetMax || saved.locations.length || saved.propertyTypes.length || saved.bedrooms !== null || saved.sizeMin || saved.sizeMax));
}

export default function ForYou({ recommendations, saved }: { recommendations: RecommendationCardData[]; saved: PreferencesPageData | null }) {
  const { user } = useAuth();
  const hydrated = useHasHydrated();
  // Narrow the list on this page only; the ranking uses the saved preferences.
  const [filters, setFilters] = useState<Preferences>({});
  const [tab, setTab] = useDiscoveryTab();
  const recentIds = useRecentlyViewed();
  const [mobileView, setMobileView] = useState<'list' | 'grid'>('list');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const firstVisit = useFirstVisit();
  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const closeOnDesktop = () => {
      if (window.innerWidth >= 768) setMobileSidebarOpen(false);
    };
    window.addEventListener('resize', closeOnDesktop);
    return () => {
      window.removeEventListener('resize', closeOnDesktop);
    };
  }, [mobileSidebarOpen]);
  const areas = uniqueSorted(recommendations.map((item) => item.address));
  const propertyTypes = uniqueSorted(recommendations.map((item) => item.propertyType));
  const personalised = isSet(saved);
  const preferences: Preferences = {
    preferredArea: saved?.locations.join(', ') || undefined,
    propertyType: saved?.propertyTypes.map(propertyTypeLabel).join(', ') || undefined,
    maxBudget: saved?.budgetMax ?? undefined,
  };
  const filtering = Object.values(filters).some(Boolean);
  // The backend already sorted these, best match first.
  let visible = recommendations.filter((listing) =>
    (!filters.preferredArea || listing.address === filters.preferredArea) &&
    (!filters.propertyType || listing.propertyType === filters.propertyType) &&
    (!filters.maxBudget || listing.price <= filters.maxBudget));
  if (tab === 'recent') visible = visible.filter(({ id }) => recentIds.includes(id)).sort((a, b) => recentIds.indexOf(a.id) - recentIds.indexOf(b.id));
  if (tab === 'newest') visible = [...visible].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const tooFew = recommendations.length > 0 && recommendations.length < MIN_RECOMMENDATIONS;

  return (
    <main className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8 max-[520px]:w-[calc(100%-20px)] max-[520px]:py-5">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
      <RecommendationGreeting firstVisit={firstVisit} personalised={personalised} firstName={user?.firstName || user?.fullName?.split(/\s+/)[0]} sidebarOpen={mobileSidebarOpen} onOpenSidebar={() => setMobileSidebarOpen(true)} />
      {!personalised ? (
        <PreferenceOnboarding />
      ) : (
        <>
          <header>
            <h1 className="sr-only">Homes picked for you</h1>
          </header>
          <div className="mt-4 mb-3 flex min-h-8 flex-wrap items-center gap-2" aria-label="Your preferences">
            {preferences.preferredArea && <FilterChip>{preferences.preferredArea}</FilterChip>}
            {preferences.propertyType && <FilterChip>{preferences.propertyType}</FilterChip>}
            {preferences.maxBudget && <FilterChip>Up to ETB {preferences.maxBudget.toLocaleString()}</FilterChip>}
            <Link href="/preferences" className="ml-auto text-xs font-semibold text-primary hover:underline">Edit preferences</Link>
          </div>
        </>
      )}

      <RecommendationFilters areas={areas} propertyTypes={propertyTypes} preferences={filters} hydrated={hydrated} onChange={(change) => setFilters((current) => ({ ...current, ...change }))} onClear={() => setFilters({})} />

      <nav aria-label="Property discovery" className="mt-6 flex gap-5 overflow-x-auto border-b border-base-content/10">
        {TABS.map(([id, label]) => <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} className={`shrink-0 border-b-2 px-1 pb-3 text-sm font-semibold ${tab === id ? 'border-primary text-base-content' : 'border-transparent text-base-content/60 hover:text-base-content'}`}>{label}</button>)}
      </nav>
      {tooFew && tab === 'matches' && !filtering && (
        <p role="status" className="mt-4 rounded-lg border border-base-content/10 bg-base-200/60 px-4 py-3 text-sm">
          Fewer than five matches were found. These are all the homes available now.
        </p>
      )}
      {!hydrated ? <CardGridSkeleton /> : visible.length ? (
        <>
          <div className="mt-4 flex justify-end gap-1 min-[768px]:hidden" role="group" aria-label="Listing layout">
            <button type="button" onClick={() => setMobileView('list')} aria-label="List view" aria-pressed={mobileView === 'list'} className={`grid size-9 place-items-center rounded-md ${mobileView === 'list' ? 'bg-primary text-primary-content' : 'text-base-content/60 hover:bg-base-200'}`}>
              <List size={18} />
            </button>
            <button type="button" onClick={() => setMobileView('grid')} aria-label="Two-column grid view" aria-pressed={mobileView === 'grid'} className={`grid size-9 place-items-center rounded-md ${mobileView === 'grid' ? 'bg-primary text-primary-content' : 'text-base-content/60 hover:bg-base-200'}`}>
              <Grid2X2 size={18} />
            </button>
          </div>
          <section className={`mt-5 grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 ${mobileView === 'list' ? 'max-[767px]:grid-cols-1' : 'max-[767px]:grid-cols-2'}`} aria-label={TABS.find(([id]) => id === tab)?.[1]}>
            {visible.map((listing) => (
              <div key={listing.id} className="flex flex-col [&>article]:flex-1">
                <ListingCard listing={listing} match={{ score: Math.min(100, listing.matchScore), reasons: listing.matchReasons }} mobileList={mobileView === 'list'} mobileCompact />
                <RelevanceRating listingId={listing.id} title={listing.title} initial={listing.userRating} />
              </div>
            ))}
          </section>
        </>
      ) : (
        <AppEmptyState
          title={filtering ? 'No homes match these filters' : tab === 'recent' ? 'No recently viewed homes' : 'No homes to recommend yet'}
          description={filtering ? 'Clear the filters to see all your recommendations.' : tab === 'recent' ? 'Open a home’s details and it will appear here for your next visit.' : 'Recommendations appear here as soon as homes are published.'}
          action={filtering ? <button type="button" className="btn btn-outline btn-sm rounded-lg" onClick={() => setFilters({})}>Clear filters</button> : undefined}
          className="mt-8 rounded-xl border border-dashed border-base-content/20 bg-base-200/50"
        />
      )}
      </div>
      <RecommendationSidebar preferences={preferences} user={user} />
      </div>
      <AppModal open={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} title="Your account" size="sm">
        <RecommendationAccountPanel preferences={preferences} user={user} />
      </AppModal>
    </main>
  );
}

function FilterChip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-primary/35 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">{children}</span>;
}
function CardGridSkeleton() {
  return <div aria-label="Loading homes" className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((key) => <div key={key} aria-hidden="true" className="skeleton h-[440px] rounded-xl" />)}</div>;
}
