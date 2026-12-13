'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search, ShieldCheck, ChevronRight } from 'lucide-react';
import { Chip } from '@/components/Blocks/Chip';
import { listingsHref } from '@/lib/query-params';

type SearchTab = 'buy' | 'rent' | 'sell';

const TRUST_STATS = [
  { n: '4,200+', label: 'Active Listings' },
  { n: '1,800+', label: 'Verified Properties' },
  { n: '12,000+', label: 'Happy Buyers' },
] as const;

/** Quick neighbourhood shortcuts shown below the search bar. */
const QUICK_AREAS = ['Bole', 'CMC', 'Old Airport', 'Kazanchis', 'Sarbet', 'Ayat'] as const;

export default function HeroSection() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SearchTab>('buy');
  const [query, setQuery] = useState('');

  function handleTabClick(tab: SearchTab) {
    if (tab === 'sell') {
      router.push('/login?role=seller');
      return;
    }
    setActiveTab(tab);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (activeTab === 'sell') {
      router.push('/login?role=seller');
      return;
    }
    // Use listingsHref so the URL schema stays in sync with /listings.
    // area is the canonical param; query-params.ts also accepts ?q= from here.
    router.push(
      listingsHref({ type: activeTab, area: query.trim() || undefined }),
    );
  }

  return (
    <section className="relative flex min-h-[620px] items-center justify-center overflow-hidden max-[520px]:min-h-[520px]">
      {/* Background photo */}
      <Image
        src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80"
        alt="Modern residential home in Addis Ababa"
        fill
        priority
        sizes="100vw"
        className="object-cover"
        unoptimized
      />

      {/* Dark overlay — readable regardless of light/dark system theme */}
      <div className="absolute inset-0 bg-black/55" />

      {/* Content */}
      <div className="relative z-10 mx-auto w-full max-w-[1500px] px-8 py-20
        max-[1160px]:px-5 max-[520px]:px-4 max-[520px]:py-14">
        <div className="mx-auto flex max-w-[760px] flex-col items-center gap-8 text-center">

          {/* Eyebrow badge */}
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20
            bg-white/10 px-4 py-1.5 text-[13px] font-medium text-white/90 backdrop-blur-sm">
            <ShieldCheck size={14} strokeWidth={2} />
            Ethiopia&apos;s most trusted real estate platform
          </span>

          {/* Headline */}
          <h1 className="text-[clamp(32px,5.5vw,58px)] font-extrabold leading-[1.08]
            tracking-[-1.5px] text-white">
            Discover a verified place
            <br className="max-[520px]:hidden" />{' '}
            you&apos;ll love to live
          </h1>

          {/* Sub-headline */}
          <p className="max-w-[520px] text-[clamp(15px,2vw,18px)] leading-relaxed text-white/75">
            Every listing is backed by audited title deeds and priced in ETB.
            Search Addis Ababa&apos;s finest properties with full confidence.
          </p>

          {/* ── Search card ── */}
          <div className="w-full max-w-[680px] overflow-hidden rounded-2xl
            border border-white/15 bg-white/10 backdrop-blur-md">

            {/* Role / intent tabs */}
            <div className="flex border-b border-white/10">
              {(['buy', 'rent', 'sell'] as SearchTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handleTabClick(tab)}
                  aria-pressed={activeTab === tab && tab !== 'sell'}
                  className={[
                    'flex-1 py-3.5 text-[13px] font-semibold capitalize transition-colors',
                    activeTab === tab && tab !== 'sell'
                      ? 'bg-primary text-primary-content'
                      : 'text-white/70 hover:bg-white/10 hover:text-white',
                  ].join(' ')}
                >
                  {tab === 'sell' ? (
                    <span className="flex items-center justify-center gap-1.5">
                      Sell <ChevronRight size={13} strokeWidth={2.5} />
                    </span>
                  ) : (
                    tab.charAt(0).toUpperCase() + tab.slice(1)
                  )}
                </button>
              ))}
            </div>

            {/* Search input */}
            <form onSubmit={handleSearch} className="flex items-center p-3">
              <div className="relative flex-1">
                <Search
                  size={16}
                  strokeWidth={2}
                  className="pointer-events-none absolute top-1/2 left-3.5
                    -translate-y-1/2 text-white/50"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Addis Ababa neighborhoods (e.g., Bole, CMC, Old Airport)..."
                  aria-label="Search neighborhoods"
                  className="h-11 w-full rounded-lg border border-white/15 bg-white/10
                    pl-9 pr-3 text-[13px] text-white placeholder:text-white/40
                    focus:border-white/30 focus:bg-white/15 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary ml-2.5 h-11 shrink-0 gap-2 rounded-lg
                  px-5 text-[13px] font-semibold"
              >
                <Search size={15} strokeWidth={2.25} />
                Search
              </button>
            </form>

            {/* Sign-in quick-link */}
            <div className="border-t border-white/10 px-4 py-3 text-center
              text-[12px] text-white/60">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-semibold text-white/90 underline-offset-2 hover:underline"
              >
                Sign in to your account
              </Link>
            </div>
          </div>

          {/* ── Quick neighbourhood Chips ── */}
          {/* Chips use listingsHref for consistent URL schema */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-[12px] text-white/50">Popular:</span>
            {QUICK_AREAS.map((area) => (
              <Link
                key={area}
                href={listingsHref({ type: activeTab !== 'sell' ? activeTab : 'buy', area })}
                className="inline-flex h-7 items-center rounded-full border border-white/20
                  bg-white/10 px-3 text-[12px] font-medium text-white/80 backdrop-blur-sm
                  transition-colors hover:border-white/40 hover:bg-white/20 hover:text-white"
              >
                {area}
              </Link>
            ))}
          </div>

          {/* Trust stats */}
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-white/70">
            {TRUST_STATS.map(({ n, label }) => (
              <div key={label} className="flex items-center gap-2 text-[13px]">
                <span className="font-bold text-white">{n}</span>
                <span>{label}</span>
              </div>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
