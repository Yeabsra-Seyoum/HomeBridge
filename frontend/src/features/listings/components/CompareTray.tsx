'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, GitCompareArrows } from 'lucide-react';
import {
  toggleComparedProperty,
  useComparedPropertyIds,
} from '@/lib/comparison-store';
import { getListingCard, isMissing } from '../api/listing';

export function CompareTray() {
  const ids = useComparedPropertyIds();
  // The compare list only stores ids; titles are looked up once each.
  const [titles, setTitles] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    for (const id of ids) {
      if (titles[id]) continue;
      void getListingCard(id).then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setTitles((all) => ({ ...all, [id]: result.data.title }));
        } else if (isMissing(result)) {
          // No longer published, so it can't be compared either.
          toggleComparedProperty(id);
        }
      });
    }
    return () => {
      cancelled = true;
    };
    // Titles are only a cache; a new one must not restart the lookups.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  if (ids.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Compare tray"
      className="fixed bottom-6 left-1/2 z-40 w-[min(96vw,680px)] -translate-x-1/2"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-base-content/15 bg-base-100 px-4 py-3 shadow-lg">
        <GitCompareArrows size={18} className="shrink-0 text-primary" />
        <div className="flex flex-1 flex-wrap items-center gap-2 overflow-hidden">
          {ids.map((id) => {
            const title = titles[id] ?? 'Loading…';
            return (
              <span
                key={id}
                className="flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[12px] font-medium text-primary"
              >
                <span className="max-w-[120px] truncate">{title}</span>
                <button
                  type="button"
                  aria-label={`Remove ${title} from compare`}
                  onClick={() => toggleComparedProperty(id)}
                  className="ml-0.5 hover:text-primary/60"
                >
                  <X size={11} strokeWidth={2.5} />
                </button>
              </span>
            );
          })}
        </div>
        <Link
          href="/compare"
          className="btn btn-primary btn-sm shrink-0 rounded-lg text-[13px] font-semibold"
        >
          Compare now →
        </Link>
      </div>
    </div>
  );
}
