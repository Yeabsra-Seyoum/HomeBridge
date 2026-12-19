'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, Undo2 } from 'lucide-react';
import { Chip } from '@/components/Blocks/Chip';
import { useToast } from '@/components/Blocks/ToastNotification';
import {
  removeSavedProperty,
  setSavedPropertyIds,
} from '@/lib/saved-store';
import {
  toggleComparedProperty,
  useIsCompared,
  useIsComparisonFull,
} from '@/lib/comparison-store';
import { saveListing, unsaveListing } from '../api/actions';
import type { ListingCardData } from '../types/listing';
import { formatETB, formatPricePerSqm } from '../utils/format';
import {
  Bed, Bath, Maximize2, MapPin, BarChart3, Bell, BellOff,
} from 'lucide-react';

type FilterTab = 'all' | 'rent' | 'buy' | 'dropped';

function SavedCard({
  listing,
  onRemove,
}: {
  listing: ListingCardData;
  onRemove: () => void;
}) {
  const compared       = useIsCompared(listing.id);
  const comparisonFull = useIsComparisonFull();
  const [alertOn, setAlertOn] = useState(false);
  const [note,    setNote]    = useState('');
  const { showToast } = useToast();

  function handleCompare() {
    if (!compared && comparisonFull) {
      showToast('You can compare up to 4 homes at a time.', 'warning');
      return;
    }
    toggleComparedProperty(listing.id);
  }

  return (
    <div className="group flex flex-col gap-4 rounded-xl border border-base-content/10 bg-base-100 p-5 transition-colors duration-200 hover:border-primary/30 sm:flex-row sm:gap-5">
      {/* Thumbnail */}
      {listing.images[0] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={listing.images[0]}
          alt={listing.title}
          className="h-36 w-full rounded-lg object-cover sm:h-28 sm:w-44 sm:shrink-0"
          loading="lazy"
        />
      )}

      {/* Detail */}
      <div className="flex flex-1 flex-col gap-2 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs text-base-content/50">
              <MapPin size={11} />
              {listing.address}, {listing.city}
            </p>
            <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-base-content">
              {listing.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove from saved"
            className="shrink-0 text-base-content/30 transition-colors hover:text-error"
          >
            <Heart size={18} fill="currentColor" className="text-error/70" />
          </button>
        </div>

        <p className="text-[17px] font-bold text-base-content">
          {formatETB(listing.price)}
          <span className="ml-1 text-sm font-normal text-base-content/50">
            · {formatPricePerSqm(listing.price, listing.squareMeters)}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-3 text-xs text-base-content/55">
          <span className="flex items-center gap-1"><Bed size={12} />{listing.bedrooms} beds</span>
          <span className="flex items-center gap-1"><Bath size={12} />{listing.bathrooms} baths</span>
          <span className="flex items-center gap-1"><Maximize2 size={11} />{listing.squareMeters} m²</span>
        </div>

        {/* Private note */}
        <textarea
          rows={1}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => { /* stub: persist note to API or localStorage */ }}
          placeholder="Add a private note…"
          className="mt-1 w-full resize-none rounded-lg border border-base-content/10 bg-base-200/40 px-3 py-2 text-xs text-base-content/70 placeholder:text-base-content/30 focus:border-primary focus:outline-none"
        />

        {/* Actions */}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Link
            href={`/listings/${listing.id}`}
            className="btn btn-primary btn-sm rounded-lg text-xs font-semibold"
          >
            View Details
          </Link>
          <button
            type="button"
            onClick={handleCompare}
            aria-pressed={compared}
            className={`btn btn-sm rounded-lg border text-xs font-medium transition-colors ${
              compared
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-base-content/15 hover:border-primary/40 hover:text-primary'
            }`}
          >
            <BarChart3 size={12} />
            {compared ? '✓ Comparing' : 'Compare'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAlertOn((a) => !a);
              showToast(
                alertOn ? 'Price alert turned off.' : 'You\'ll be notified of price changes.',
                'info',
              );
            }}
            aria-pressed={alertOn}
            className="btn btn-sm rounded-lg border border-base-content/15 text-xs font-medium hover:border-primary/40 hover:text-primary"
          >
            {alertOn ? <BellOff size={12} /> : <Bell size={12} />}
            {alertOn ? 'Alert on' : 'Alert off'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SavedClient({ listings }: { listings: ListingCardData[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [removedId, setRemovedId]   = useState<string | null>(null);
  const [removedList, setRemovedList] = useState<string[]>([]);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Listing rows come from GET /listings/saved/all; mirror them into the
  // saved store so the hearts on browse cards match the backend.
  useEffect(() => {
    setSavedPropertyIds(listings.map((listing) => listing.id));
  }, [listings]);

  const savedListings = listings;

  // Filter tabs
  const tabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: 'all',     label: 'All',          count: savedListings.length },
    { id: 'rent',    label: 'For rent',     count: 0 },  // every HomeBridge listing is for sale
    { id: 'buy',     label: 'For sale',     count: savedListings.length },
    { id: 'dropped', label: 'Price dropped', count: 0 },
  ];

  const displayed = activeTab === 'all' || activeTab === 'buy'
    ? savedListings
    : [];

  async function handleRemove(id: string) {
    // Soft-remove: hide with fade, offer 5-s undo
    setRemovedList((prev) => [...prev, id]);
    removeSavedProperty(id);
    const result = await unsaveListing(id);
    if (!result.ok) showToast(result.message, 'error');
    else router.refresh();

    if (undoTimer.current) clearTimeout(undoTimer.current);
    setRemovedId(id);
    showToast(
      'Removed from saved.',
      'info',
      5000,
    );

    undoTimer.current = setTimeout(() => {
      setRemovedId(null);
    }, 5000);
  }

  async function handleUndo() {
    if (!removedId) return;
    const result = await saveListing(removedId);
    if (result.ok) router.refresh();
    setRemovedList((prev) => prev.filter((id) => id !== removedId));
    setRemovedId(null);
    if (undoTimer.current) clearTimeout(undoTimer.current);
  }

  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);

  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8 max-[520px]:w-[calc(100%-20px)]">

      <h1 className="mb-1 text-[clamp(22px,3vw,30px)] font-extrabold tracking-tight text-base-content">
        Saved homes
      </h1>
      <p className="mb-6 text-sm text-base-content/50">{savedListings.length} saved propert{savedListings.length !== 1 ? 'ies' : 'y'}</p>

      {/* Filter chips */}
      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map(({ id, label, count }) => (
          <Chip
            key={id}
            label={label}
            count={count}
            selected={activeTab === id}
            onClick={() => setActiveTab(id)}
          />
        ))}
      </div>

      {/* Undo banner */}
      {removedId && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-base-content/10 bg-base-200 px-4 py-3 text-sm">
          Property removed.
          <button
            type="button"
            onClick={handleUndo}
            className="ml-auto flex items-center gap-1.5 font-semibold text-primary hover:underline"
          >
            <Undo2 size={14} /> Undo
          </button>
        </div>
      )}

      {/* List */}
      {displayed.length === 0 ? (
        <div className="flex flex-col items-center gap-5 rounded-2xl border border-dashed border-base-content/15 py-16 text-center">
          <Heart size={36} className="text-base-content/20" />
          <div>
            <p className="font-semibold text-base-content">No saved homes yet</p>
            <p className="mt-1 text-sm text-base-content/50">
              Tap the heart icon on any listing to save it here.
            </p>
          </div>
          <Link href="/listings" className="btn btn-primary btn-sm rounded-xl text-sm font-semibold">
            Browse properties
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {displayed
            .filter((l) => !removedList.includes(l.id))
            .map((listing) => (
              <div
                key={listing.id}
                className="transition-opacity duration-200"
                style={{ opacity: removedId === listing.id ? 0 : 1 }}
              >
                <SavedCard listing={listing} onRemove={() => handleRemove(listing.id)} />
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
