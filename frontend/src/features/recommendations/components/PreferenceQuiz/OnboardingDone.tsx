'use client';

import { BadgeCheck, MapPin, Sparkles } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useApiClient } from '@/providers/AuthProvider';
import {
  budgetFor,
  getMatches,
  getOnboardingOptions,
  type MatchedListing,
  type OnboardingAnswers,
  type OnboardingOptions,
} from '../../api/onboarding';
import { formatBedrooms, formatPrice } from './format';
import { clearDraft, readDraft } from './quiz-draft';

// How long the payoff shows before moving on, and the most we wait for the
// matches to load before going anyway.
const SHOW_FOR_MS = 4000;
const MAX_WAIT_MS = 2500;
const DESTINATION = '/';

type Summary = {
  answers: OnboardingAnswers;
  options: OnboardingOptions | null;
  total: number | null;
  listings: MatchedListing[];
};

function MatchCard({
  listing,
  index,
}: {
  listing: MatchedListing;
  index: number;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = listing.images[0];
  const tilt =
    ['-rotate-2', 'rotate-0 -translate-y-2', 'rotate-2'][index] ?? '';

  return (
    <article
      className={`animate-rise-in motion-safe-only w-full overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-[0_12px_32px_-12px_rgba(17,24,39,0.25)] sm:w-[200px] ${tilt}`}
      style={{ animationDelay: `${450 + index * 60}ms` }}
    >
      <div className="relative h-28 bg-base-200">
        {image && !imageFailed && (
          <Image
            src={image}
            alt=""
            fill
            unoptimized
            sizes="200px"
            className="object-cover"
            onError={() => setImageFailed(true)}
          />
        )}
        <span className="absolute left-2 top-2 flex items-center gap-1 rounded-md bg-base-100/95 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
          <BadgeCheck size={11} aria-hidden /> Verified
        </span>
        <span className="absolute bottom-2 left-2 rounded-md bg-base-100/95 px-1.5 py-0.5 text-[10px] font-semibold text-base-content">
          For Sale
        </span>
        <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-neutral px-1.5 py-0.5 text-[10px] font-semibold text-neutral-content">
          <Sparkles size={10} aria-hidden /> {listing.matchScore}% match
        </span>
      </div>
      <div className="grid gap-1 p-3 text-left">
        <p className="flex items-center gap-1 text-[11px] text-base-content/60">
          <MapPin size={11} aria-hidden /> {listing.address}, {listing.city}
        </p>
        <p className="truncate text-sm font-semibold capitalize">
          {listing.title}
        </p>
        <p className="text-sm font-bold">
          {formatPrice(listing.price, listing.currency)}
        </p>
      </div>
    </article>
  );
}

// "You're all set": the match count and three matched homes, then it moves on
// to the home page by itself. There is no button to press.
export function OnboardingDone() {
  const router = useRouter();
  const api = useApiClient();
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [ready, setReady] = useState(false);

  // Load what the buyer answered and the homes that match it.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const answers = readDraft(user.id);
    const giveUp = window.setTimeout(() => setReady(true), MAX_WAIT_MS);

    (async () => {
      const optionsResult = await getOnboardingOptions(api);
      const options = optionsResult.success ? optionsResult.data : null;
      const matches = await getMatches(api, answers, options);
      if (cancelled) return;
      setSummary({
        answers,
        options,
        total: matches.success ? matches.data.total : null,
        listings: matches.success ? matches.data.listings : [],
      });
      setReady(true);
    })().catch(() => setReady(true));

    return () => {
      cancelled = true;
      window.clearTimeout(giveUp);
    };
  }, [api, user]);

  // Once the content is in, show it for a moment and continue.
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      if (user) clearDraft(user.id);
      router.replace(DESTINATION);
    }, SHOW_FOR_MS);
    return () => window.clearTimeout(timer);
  }, [ready, router, user]);

  const firstName = user?.firstName;
  const chips = summary
    ? [
        budgetFor(summary.options, summary.answers.budgetId)?.label,
        summary.answers.areas.length > 0
          ? summary.answers.areas.join(' · ')
          : undefined,
        formatBedrooms(summary.answers.bedrooms) || undefined,
      ].filter(Boolean)
    : [];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-primary/8 via-base-100 to-base-100 px-5 py-12 text-center">
      <div className="relative">
        <span className="animate-ping motion-safe-only absolute inset-0 rounded-2xl bg-primary/15 [animation-iteration-count:2]" />
        <span className="animate-pop-in motion-safe-only relative grid size-16 place-items-center rounded-2xl bg-base-100 text-primary shadow-[0_10px_30px_-10px_rgba(24,119,232,0.6)]">
          <Sparkles size={30} aria-hidden />
        </span>
      </div>

      <h1
        className="animate-rise-in motion-safe-only mt-7 text-[28px] font-bold tracking-[-0.6px] sm:text-[34px]"
        style={{ animationDelay: '120ms' }}
      >
        You&apos;re all set{firstName ? `, ${firstName}` : ''}
      </h1>

      <p
        className="animate-rise-in motion-safe-only mt-2 min-h-6 text-[15px] text-base-content/70"
        style={{ animationDelay: '200ms' }}
        aria-live="polite"
      >
        {summary?.total === 0 ? (
          "No exact matches yet. We'll show the closest homes."
        ) : summary?.total ? (
          <>
            We found{' '}
            <strong className="text-base-content">
              {summary.total} verified homes
            </strong>{' '}
            that match what you told us.
          </>
        ) : (
          'Setting up your feed…'
        )}
      </p>

      {chips.length > 0 && (
        <ul
          className="animate-rise-in motion-safe-only mt-4 flex flex-wrap justify-center gap-2"
          style={{ animationDelay: '280ms' }}
          aria-label="Your preferences"
        >
          {chips.map((chip) => (
            <li
              key={chip}
              className="rounded-full border border-primary/30 bg-primary/8 px-3 py-1 text-xs font-semibold text-primary"
            >
              {chip}
            </li>
          ))}
        </ul>
      )}

      {summary && summary.listings.length > 0 && (
        <div className="mt-10 flex w-full max-w-[680px] flex-col items-center gap-4 sm:flex-row sm:items-end sm:justify-center">
          {summary.listings.map((listing, index) => (
            <MatchCard key={listing.id} listing={listing} index={index} />
          ))}
        </div>
      )}

      <div
        className="mt-12 grid w-full max-w-60 gap-2.5"
        role="status"
        aria-live="polite"
      >
        <div className="h-1 overflow-hidden rounded-full bg-base-300">
          {ready && (
            <span
              className="animate-fill block h-full origin-left rounded-full bg-primary"
              style={{ animationDuration: `${SHOW_FOR_MS}ms` }}
            />
          )}
        </div>
        <p className="text-xs text-base-content/55">
          Taking you to your homes…
        </p>
      </div>
    </div>
  );
}
