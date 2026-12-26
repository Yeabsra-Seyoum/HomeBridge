'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import {
  SlidersHorizontal,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/Blocks/ToastNotification';
import { SkeletonCard } from '@/components/Blocks/Skeleton';
import ListingCard from './ListingCard';
import { FilterRail } from './FilterRail';
import { ActiveFilters } from './ActiveFilters';
import { CompareTray } from './CompareTray';
import {
  getComparedPropertyIds,
  toggleComparedProperty,
  useIsComparisonFull,
} from '@/lib/comparison-store';
import { useListingQuery } from '../hooks/useListingQuery';
import {
  getListingsPage,
  type AreaCount,
  type ListingsResult,
} from '../api/listings';
import { SORT_OPTIONS } from '../types/query';
import { useAuthContext } from '@/providers/AuthProvider';

const PAGE_SIZE_SKELETONS = 6;

function ListingSearch({
  initialValue,
  onSearch,
}: {
  initialValue: string;
  onSearch: (value: string | undefined) => void;
}) {
  const [searchValue, setSearchValue] = useState(initialValue);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(searchValue.trim() || undefined);
      }}
      className="mb-5 flex items-center gap-2"
    >
      <div className="relative flex-1">
        <Search
          size={18}
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-base-content/45"
        />
        <input
          type="search"
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          placeholder="Search properties, neighborhoods, cities..."
          aria-label="Search properties"
          className="h-12 w-full rounded-xl border border-base-content/15 bg-base-100 pr-11 pl-10 text-sm text-base-content placeholder:text-base-content/40 focus:border-primary focus:outline-none"
        />
        {searchValue && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setSearchValue('');
              onSearch(undefined);
            }}
            className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-base-content/50 hover:bg-base-200 hover:text-base-content"
          >
            <X size={17} />
          </button>
        )}
      </div>
      <button
        type="submit"
        className="btn btn-primary h-12 min-h-0 rounded-xl px-5 text-sm font-semibold"
      >
        Search
      </button>
    </form>
  );
}

export function ExploreClient({
  initial,
  areas,
}: {
  initial: ListingsResult;
  areas: AreaCount[];
}) {
  const { query, setQuery } = useListingQuery();
  // The last page that loaded stays visible when a later request fails.
  const [data, setData]   = useState(initial.ok ? initial.page : null);
  const [error, setError] = useState(initial.ok ? null : initial.message);
  const [isPending, startTransition] = useTransition();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const comparisonFull = useIsComparisonFull();
  const { showToast } = useToast();
  const { status } = useAuthContext();
  const isGuest = status === 'guest';

  // Only the answer to the newest request counts.
  const latestRequest = useRef(0);
  function load() {
    const request = ++latestRequest.current;
    startTransition(async () => {
      const result = await getListingsPage(query);
      if (request !== latestRequest.current) return;
      if (result.ok) setData(result.page);
      setError(result.ok ? null : result.message);
    });
  }

  // Re-fetch when the URL query changes. The server already loaded the first.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    query.type, query.area, query.beds, query.min, query.max,
    query.ptype, query.smin, query.smax, query.finish,
    query.sort, query.page,
  ]);

  function clearAllFilters() {
    setQuery({ type: undefined, area: undefined, beds: undefined,
               min: undefined, max: undefined, ptype: undefined,
               smin: undefined, smax: undefined, finish: undefined });
  }

  function handleCompareToggle(id: string) {
    const ids = getComparedPropertyIds();
    if (!ids.includes(id) && comparisonFull) {
      showToast('You can compare up to 4 homes at a time.', 'warning');
      return;
    }
    toggleComparedProperty(id);
  }

  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8 max-[520px]:w-[calc(100%-20px)]">

      {/* ── Page header ── */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[clamp(22px,3vw,30px)] font-extrabold tracking-tight text-base-content">
            Browse properties
          </h1>
          <p className="mt-1 text-sm text-base-content/55">
            {isPending ? (
              <span className="inline-block h-4 w-48 animate-pulse rounded bg-base-300" aria-hidden />
            ) : (
              data && <>Showing <strong>{data.total}</strong> verified {data.total === 1 ? 'home' : 'homes'} in Addis Ababa</>
            )}
          </p>
        </div>

        {/* Top controls */}
        <div className="flex items-center gap-2">
          {/* Sort */}
          <select
            aria-label="Sort listings"
            value={query.sort ?? 'recommended'}
            onChange={(e) => setQuery({ sort: e.target.value })}
            className="h-9 rounded-lg border border-base-content/15 bg-base-100 px-3 text-sm text-base-content focus:border-primary focus:outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {/* Mobile filter toggle */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="btn btn-ghost h-9 min-h-0 gap-1.5 rounded-lg border border-base-content/15 text-sm md:hidden"
          >
            <SlidersHorizontal size={15} />
            Filters
          </button>
        </div>
      </div>

      {/* ── URL-synced property search ── */}
      <ListingSearch
        key={query.area ?? ''}
        initialValue={query.area ?? ''}
        onSearch={(area) => setQuery({ area })}
      />

      {/* ── Error banner ── */}
      {error && (
        <div role="alert" className="mb-4 flex items-center gap-3 rounded-xl border border-error/30 bg-error/8 px-4 py-3 text-sm text-error">
          <RefreshCw size={15} />
          {error}
          <button
            type="button"
            onClick={load}
            className="ml-auto font-semibold underline-offset-2 hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── Guest nudge banner ── */}
      {isGuest && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
          <span className="text-base-content/75">
            <strong className="text-base-content">Sign in</strong> to save homes, compare listings, and get personalised recommendations.
          </span>
          <Link
            href="/login?next=/listings"
            className="btn btn-primary btn-sm shrink-0 rounded-lg text-xs font-semibold"
          >
            Sign in free
          </Link>
        </div>
      )}

      {/* ── Main two-column layout ── */}
      <div className="flex gap-8">

        {/* Desktop FilterRail — sticky 272px */}
        <div className="hidden shrink-0 md:block" style={{ width: 272 }}>
          <div className="sticky top-[100px]">
            <FilterRail query={query} areas={areas} onChange={setQuery} />
          </div>
        </div>

        {/* Results column */}
        <div className="min-w-0 flex-1">
          {/* Active filter chips */}
          <div className="mb-5">
            <ActiveFilters
              query={query}
              total={data?.total ?? 0}
              onChange={setQuery}
              onClearAll={clearAllFilters}
            />
          </div>

          {/* Loading skeleton grid */}
          {isPending ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: PAGE_SIZE_SKELETONS }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : !data ? null : data.items.length === 0 ? (
            /* ── Empty state ── */
            <div className="flex flex-col items-center gap-5 rounded-2xl border border-dashed border-base-content/15 bg-base-200/40 py-16 text-center">
              <Search size={36} className="text-base-content/25" />
              <div>
                <p className="font-semibold text-base-content">No listings found</p>
                <p className="mt-1 text-sm text-base-content/55">
                  No published home matches all of these filters. Try removing one.
                </p>
              </div>
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn btn-ghost btn-sm rounded-lg border border-base-content/15 text-sm"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            /* ── Results grid ── */
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  onCompareToggle={() => handleCompareToggle(listing.id)}
                />
              ))}
            </div>
          )}

          {/* ── Pagination ── */}
          {data && data.totalPages > 1 && !isPending && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={data.page <= 1}
                onClick={() => setQuery({ page: data.page - 1 })}
                className="btn btn-ghost btn-sm rounded-lg border border-base-content/15 disabled:opacity-40"
              >
                ← Prev
              </button>
              <span className="text-sm text-base-content/60">
                Page {data.page} of {data.totalPages}
              </span>
              <button
                type="button"
                disabled={data.page >= data.totalPages}
                onClick={() => setQuery({ page: data.page + 1 })}
                className="btn btn-ghost btn-sm rounded-lg border border-base-content/15 disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Mobile filter bottom sheet ── */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex flex-col md:hidden">
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileFiltersOpen(false)}
            aria-hidden
          />
          <div className="max-h-[82vh] overflow-y-auto rounded-t-2xl border-t border-base-content/10 bg-base-100 px-5 pb-8 pt-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-semibold">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="btn btn-ghost btn-sm rounded-lg"
              >
                <X size={18} />
              </button>
            </div>
            <FilterRail query={query} areas={areas} onChange={setQuery} />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="btn btn-primary btn-block mt-6 rounded-xl"
            >
              Show {data?.total ?? 0} results
            </button>
          </div>
        </div>
      )}

      {/* Compare tray (fixed bottom bar) */}
      <CompareTray />
    </div>
  );
}
