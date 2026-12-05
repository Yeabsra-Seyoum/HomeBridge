import Link from 'next/link';
import { Bell, CheckCircle2, Circle, Home, X } from 'lucide-react';
import type { Preferences } from '../types/preferences';

export default function RecommendationSidebar({
  preferences,
  mobileOpen = false,
  onClose,
}: {
  preferences: Preferences;
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const filledPreferences = [
    preferences.preferredArea,
    preferences.propertyType,
    preferences.maxBudget,
  ].filter(Boolean).length;
  const completion = Math.round((filledPreferences / 3) * 100);
  return (
    <aside
      aria-label={mobileOpen ? 'Buyer sidebar' : 'Buyer dashboard'}
      aria-modal={mobileOpen || undefined}
      role={mobileOpen ? 'dialog' : undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
      className={`grid gap-4 lg:sticky lg:top-5 ${mobileOpen ? 'max-[767px]:fixed max-[767px]:inset-0 max-[767px]:z-[80] max-[767px]:block max-[767px]:overflow-y-auto max-[767px]:bg-base-content/35 max-[767px]:p-4' : 'max-[767px]:hidden'}`}
    >
      <div className="space-y-4 max-[767px]:mx-auto max-[767px]:max-w-lg">
        <div className="hidden min-h-10 items-center justify-between rounded-xl border border-base-content/10 bg-base-100 px-3 max-[767px]:flex">
          <span className="text-sm font-bold">Your account</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close buyer sidebar"
            className="grid size-9 place-items-center rounded-full text-base-content/65 hover:bg-base-200"
          >
            <X size={18} />
          </button>
        </div>
        <section className="rounded-xl border border-base-content/10 bg-base-100 p-4 text-base-content shadow-sm">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-content"
            >
              HB
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xs font-bold text-base-content">
                Buyer profile
              </h2>
              <p className="truncate text-[10px] text-base-content/60">
                HomeBridge account
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-[10px] font-semibold">
            <span>Preference strength</span>
            <span className="text-primary">{completion}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Preference strength"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completion}
            className="mt-1 h-1 overflow-hidden rounded-full bg-base-300"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${completion}%` }}
            />
          </div>
          <ul className="mt-2.5 space-y-1.5 text-[10px] leading-tight text-base-content/60">
            <li className="flex items-center gap-1.5">
              <Circle size={11} />
              Email verification status unavailable
            </li>
            <li className="flex items-center gap-1.5">
              {completion === 100 ? (
                <CheckCircle2 size={11} className="text-success" />
              ) : (
                <Circle size={11} />
              )}
              Preferences{' '}
              {completion === 100
                ? 'complete'
                : `${filledPreferences} of 3 set`}
            </li>
            <li className="flex items-center gap-1.5">
              <Circle size={11} />
              Phone number status unavailable{' '}
              <Link
                href="/settings?section=profile"
                className="ml-auto font-semibold text-primary"
              >
                Add
              </Link>
            </li>
          </ul>
        </section>
        <section className="rounded-xl border border-base-content/10 bg-base-100 p-4 text-base-content shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold">Active deals</h2>
            <Link
              className="text-[10px] font-semibold text-primary"
              href="/contracts"
            >
              View all
            </Link>
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-lg bg-base-200 p-2">
            <div className="grid size-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
              <Home size={15} />
            </div>
            <p className="text-[10px] leading-4 text-base-content/60">
              No active deals to show yet.
            </p>
          </div>
        </section>
        <section className="rounded-xl border border-base-content/10 bg-base-100 p-4 text-base-content shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold">Saved searches</h2>
            <Link
              className="text-[10px] font-semibold text-primary"
              href="/listings"
            >
              Browse
            </Link>
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-lg bg-base-200 p-2">
            <Bell size={14} className="shrink-0 text-base-content/60" />
            <p className="text-[10px] leading-4 text-base-content/60">
              No saved searches yet.
            </p>
          </div>
        </section>
      </div>
    </aside>
  );
}
