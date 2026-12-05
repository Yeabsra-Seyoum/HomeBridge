'use client';

import Link from 'next/link';
import { X, GitCompareArrows } from 'lucide-react';
import {
  getComparedPropertyIds,
  toggleComparedProperty,
  useComparisonCount,
} from '@/lib/comparison-store';
import { demoListings } from '../api/demo-listings';

export function CompareTray() {
  const count = useComparisonCount();
  if (count === 0) return null;

  const ids   = getComparedPropertyIds();
  const items = ids.map(
    (id) => demoListings.find((l) => l.id === id) ?? { id, title: id },
  );

  return (
    <div
      role="region"
      aria-label="Compare tray"
      className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 w-[min(96vw,680px)]"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-base-content/15 bg-base-100 px-4 py-3 shadow-lg">
        <GitCompareArrows size={18} className="shrink-0 text-primary" />
        <div className="flex flex-1 flex-wrap items-center gap-2 overflow-hidden">
          {items.map((item) => (
            <span
              key={item.id}
              className="flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[12px] font-medium text-primary"
            >
              <span className="max-w-[120px] truncate">{item.title}</span>
              <button
                type="button"
                aria-label={`Remove ${item.title} from compare`}
                onClick={() => toggleComparedProperty(item.id)}
                className="ml-0.5 hover:text-primary/60"
              >
                <X size={11} strokeWidth={2.5} />
              </button>
            </span>
          ))}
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
