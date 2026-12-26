import { ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { AppBadge } from '@/components/Blocks/Badge';
import { listingsHref } from '@/lib/query-params';

import type { ListingStats } from '../api/listing-stats';
import heroPhoto from '../assets/hero_bg.jpeg';
import HeroSearch from './HeroSearch';

// Photo from Unsplash (unsplash.com/license), saved in the project so the
// hero does not depend on Unsplash being reachable.
const numberFormat = new Intl.NumberFormat('en-US');

// One-tap searches for the areas people look at most.
const quickAreas = [
  'Bole',
  'CMC',
  'Old Airport',
  'Kazanchis',
  'Sarbet',
  'Ayat',
];

export default function Hero({ stats }: { stats: ListingStats | null }) {
  const trustNumbers = stats && [
    {
      value: numberFormat.format(stats.verifiedHomes),
      label: 'verified homes',
    },
    {
      value: numberFormat.format(stats.approvedCompanies),
      label: 'approved companies',
    },
    {
      value: numberFormat.format(stats.neighbourhoods),
      label: 'neighbourhoods',
    },
  ];

  return (
    // The negative top margin pulls the photo up to the top of the window,
    // behind the navbar, so the navbar floats on it. Each value is the
    // navbar's height plus its margins at that breakpoint (see Navbar.tsx).
    <section
      aria-labelledby="hero-title"
      className="relative isolate -mt-[110px] overflow-hidden bg-gray-950 text-white max-[940px]:-mt-[102px] max-[520px]:-mt-[84px]"
    >
      <Image
        src={heroPhoto}
        alt=""
        fill
        priority
        placeholder="blur"
        sizes="100vw"
        className="-z-20 object-cover"
      />
      {/* Darkens the photo so the white text stays readable. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-b from-gray-950/75 via-gray-950/40 to-gray-950/85"
      />

      <div className="mx-auto flex max-w-5xl flex-col items-center px-4 pt-[184px] pb-16 text-center max-[940px]:pt-[164px] max-[520px]:pt-[120px] max-[520px]:pb-10">
        <AppBadge
          tone="dark"
          icon={<ShieldCheck size={14} />}
          className="rounded-full px-3 py-3 ring-1 ring-white/20"
        >
          Every listing checked by HomeBridge
        </AppBadge>

        <h1
          id="hero-title"
          className="mt-5 max-w-3xl text-[clamp(36px,6vw,68px)] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance"
        >
          Find a verified home in Addis Ababa
        </h1>
        <p className="mt-4 max-w-xl text-[clamp(15px,1.6vw,18px)] text-white/85">
          Buy from approved companies. Chat, sign and pay in one place.
        </p>

        <div className="mt-8 w-full max-w-3xl text-base-content">
          <HeroSearch />
        </div>

        <nav
          aria-label="Popular areas"
          className="mt-5 flex flex-wrap items-center justify-center gap-2"
        >
          <span className="text-sm text-white/70">Popular:</span>
          {quickAreas.map((area) => (
            <Link
              key={area}
              href={listingsHref({ area })}
              className="inline-flex h-8 items-center rounded-full border border-white/25 bg-white/10 px-3.5 text-sm font-medium text-white/90 backdrop-blur-sm transition-colors hover:border-white/50 hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {area}
            </Link>
          ))}
        </nav>

        {trustNumbers && <dl className="mt-10 grid w-full max-w-2xl grid-cols-3 gap-4 max-[520px]:mt-8">
          {trustNumbers.map((item) => (
            <div
              key={item.label}
              className="flex flex-col-reverse items-center gap-1"
            >
              <dt className="text-xs text-white/75 sm:text-sm">{item.label}</dt>
              <dd className="text-[clamp(22px,3vw,32px)] font-extrabold tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>}
      </div>
    </section>
  );
}
