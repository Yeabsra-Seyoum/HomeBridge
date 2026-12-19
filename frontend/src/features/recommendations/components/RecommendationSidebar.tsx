import Link from 'next/link';
import { Bell, CheckCircle2, Circle, Home } from 'lucide-react';
import type { AuthUser } from '@/types/auth';
import type { Preferences } from '../types/preferences';

function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function RecommendationSidebar({
  preferences,
  user = null,
  inModal = false,
}: {
  preferences: Preferences;
  user?: AuthUser | null;
  inModal?: boolean;
}) {
  const displayName = user?.fullName?.trim() || user?.firstName?.trim() || 'Buyer';
  const email = user?.email ?? '';
  const avatarInitials = initialsOf(user?.fullName || user?.firstName || '') || 'B';
  const filledPreferences = [
    preferences.preferredArea,
    preferences.propertyType,
    preferences.maxBudget,
  ].filter(Boolean).length;
  const completion = Math.round((filledPreferences / 3) * 100);
  return (
    <aside aria-label="Buyer dashboard" className={`grid ${inModal ? 'gap-0 overflow-hidden rounded-xl bg-base-100' : 'sticky top-5 gap-4 max-[767px]:hidden'}`}>
      <div className={inModal ? 'space-y-0 bg-base-100' : 'space-y-4'}>
        <section className={`${inModal ? 'border-b border-base-content/10' : 'rounded-xl border border-base-content/10 shadow-sm'} bg-base-100 p-4 text-base-content`}>
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-content"
            >
              {avatarInitials}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xs font-bold text-base-content">
                {displayName}
              </h2>
              {email && (
                <p className="truncate text-[10px] text-base-content/60">
                  {email}
                </p>
              )}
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
        <section className={`${inModal ? 'border-b border-base-content/10' : 'rounded-xl border border-base-content/10 shadow-sm'} bg-base-100 p-4 text-base-content`}>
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
        <section className={`${inModal ? '' : 'rounded-xl border border-base-content/10 shadow-sm'} bg-base-100 p-4 text-base-content`}>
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

export function RecommendationAccountPanel({ preferences, user = null }: { preferences: Preferences; user?: AuthUser | null }) {
  return <RecommendationSidebar preferences={preferences} user={user} inModal />;
}
