'use client';

import type { ReactNode } from 'react';
import ListingCard from '@/features/listings/components/ListingCard';
import type { ListingCardData } from '@/features/listings/types/listing';
import { hasPreferences, rankListings, type RankedListing } from '../lib/match';
import {
  clearPreferences,
  setPreferences,
  useHasHydrated,
  usePreferences,
} from '../lib/preferences-store';
import type { Preferences } from '../types/preferences';

const BUDGET_OPTIONS = [4_000_000, 6_000_000, 8_000_000, 10_000_000, 15_000_000, 25_000_000];

function formatBudget(amount: number) {
  return `Up to ETB ${amount / 1_000_000}M`;
}

function uniqueSorted(values: string[]) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

export default function ForYou({ listings }: { listings: ListingCardData[] }) {
  const hydrated = useHasHydrated();
  const savedPreferences = usePreferences();

  const areas = uniqueSorted(listings.map((listing) => listing.address));
  const propertyTypes = uniqueSorted(listings.map((listing) => listing.propertyType));

  // Ignore saved choices that are no longer offered (for example an area with
  // no listings left), so the dropdowns always show what the results use.
  const preferences: Preferences = {
    preferredArea: areas.find((area) => area === savedPreferences.preferredArea),
    propertyType: propertyTypes.find((type) => type === savedPreferences.propertyType),
    maxBudget: BUDGET_OPTIONS.find((amount) => amount === savedPreferences.maxBudget),
  };
  const personalised = hasPreferences(preferences);

  const ranked = rankListings(listings, preferences);
  const bestMatches = ranked.filter(({ match }) => match.score === 100);
  const closeMatches = ranked.filter(({ match }) => match.score > 0 && match.score < 100);

  function update(change: Partial<Preferences>) {
    setPreferences({ ...preferences, ...change });
  }

  return (
    <main className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-12 max-[520px]:w-[calc(100%-20px)] max-[520px]:py-8">
      <header>
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">For you</p>
        <h1 className="mt-2 text-[clamp(30px,3.6vw,44px)] font-extrabold leading-tight tracking-[-1px]">
          Homes picked for you
        </h1>
        <p className="mt-2 max-w-2xl text-base-content/70">
          Tell us where you want to live, what kind of home you need and your budget. We rank
          every verified listing by how well it fits.
        </p>
      </header>

      <form
        aria-label="Your preferences"
        className="card mt-8 border border-base-content/10 bg-base-100"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="card-body grid gap-x-4 gap-y-1 p-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Area</legend>
            <select
              className="select w-full"
              value={preferences.preferredArea ?? ''}
              disabled={!hydrated}
              onChange={(event) => update({ preferredArea: event.target.value || undefined })}
            >
              <option value="">Any area</option>
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Home type</legend>
            <select
              className="select w-full"
              value={preferences.propertyType ?? ''}
              disabled={!hydrated}
              onChange={(event) => update({ propertyType: event.target.value || undefined })}
            >
              <option value="">Any type</option>
              {propertyTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Max budget</legend>
            <select
              className="select w-full"
              value={preferences.maxBudget ?? ''}
              disabled={!hydrated}
              onChange={(event) =>
                update({ maxBudget: Number(event.target.value) || undefined })
              }
            >
              <option value="">Any budget</option>
              {BUDGET_OPTIONS.map((amount) => (
                <option key={amount} value={amount}>
                  {formatBudget(amount)}
                </option>
              ))}
            </select>
          </fieldset>

          <button
            type="button"
            className="btn btn-ghost rounded-lg sm:justify-self-start lg:mb-1"
            disabled={!hydrated || !personalised}
            onClick={clearPreferences}
          >
            Clear
          </button>
        </div>
      </form>

      {!hydrated ? (
        <CardGridSkeleton />
      ) : !personalised ? (
        <>
          <div role="status" className="alert mt-8 border-base-content/10 bg-base-200">
            Choose an area, home type or budget above to get picks made for you. Until then,
            here are the latest verified homes.
          </div>
          <ResultsSection
            title="Recently verified"
            items={listings.map((listing) => ({ listing }))}
          />
        </>
      ) : bestMatches.length === 0 && closeMatches.length === 0 ? (
        <div className="card mt-8 items-center gap-3 border border-dashed border-base-content/20 bg-base-200 p-10 text-center">
          <p className="text-lg font-semibold">No homes match yet</p>
          <p className="max-w-md text-base-content/70">
            Nothing fits these preferences right now. Try a bigger budget or another area, or
            check back as new homes are verified.
          </p>
          <button type="button" className="btn btn-outline btn-sm rounded-lg" onClick={clearPreferences}>
            Clear preferences
          </button>
        </div>
      ) : (
        <>
          <p role="status" className="mt-8 text-sm text-base-content/70">
            {summary(bestMatches.length, closeMatches.length)}
          </p>
          {bestMatches.length > 0 && (
            <ResultsSection
              title="Best matches"
              description="These meet everything you asked for."
              items={bestMatches}
            />
          )}
          {closeMatches.length > 0 && (
            <ResultsSection
              title="Close matches"
              description="These meet some of your preferences. The green ticks show which."
              items={closeMatches}
            />
          )}
        </>
      )}
    </main>
  );
}

function summary(best: number, close: number) {
  const homes = (count: number) => `${count} ${count === 1 ? 'home' : 'homes'}`;
  const verb = (count: number, singular: string, plural: string) =>
    count === 1 ? singular : plural;
  const bestPart = `${homes(best)} ${verb(best, 'matches', 'match')} everything you asked for`;
  const closePart = `${verb(close, 'comes', 'come')} close`;
  if (best === 0) return `No perfect matches, but ${homes(close)} ${closePart}.`;
  if (close === 0) return `${bestPart}.`;
  return `${bestPart}, and ${close} more ${closePart}.`;
}

function ResultsSection({
  title,
  description,
  items,
}: {
  title: string;
  description?: ReactNode;
  items: { listing: ListingCardData; match?: RankedListing['match'] }[];
}) {
  return (
    <section className="mt-8" aria-label={title}>
      <h2 className="text-2xl font-extrabold tracking-[-0.5px]">{title}</h2>
      {description && <p className="mt-1 text-base-content/70">{description}</p>}
      <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ listing, match }) => (
          <ListingCard key={listing.id} listing={listing} match={match} />
        ))}
      </div>
    </section>
  );
}

function CardGridSkeleton() {
  return (
    <div aria-hidden="true" className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((key) => (
        <div key={key} className="skeleton h-[440px] rounded-box" />
      ))}
    </div>
  );
}
