import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import type { AreaStat } from '../api/listing-stats';
import SectionHeader from './SectionHeader';

// Free photos from Unsplash (unsplash.com/license). Areas without a photo
// show a plain blue tile.
function unsplashPhoto(id: string) {
  return `https://images.unsplash.com/photo-${id}?w=900&q=70&auto=format&fit=crop`;
}

const areaPhotos: Record<string, string> = {
  bole: unsplashPhoto('1512917774080-9991f1c4c750'),
  cmc: unsplashPhoto('1564013799919-ab600027ffc6'),
  sarbet: unsplashPhoto('1600607687939-ce8a6c25118c'),
  ayat: unsplashPhoto('1600566753190-17f0baa2a6c3'),
};

const numberFormat = new Intl.NumberFormat('en-US');

export default function AreaTiles({ areas }: { areas: AreaStat[] }) {
  if (areas.length === 0) return null;

  return (
    <section
      aria-labelledby="popular-areas-title"
      className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-14 max-[520px]:w-[calc(100%-20px)] max-[520px]:py-10"
    >
      <SectionHeader
        id="popular-areas-title"
        eyebrow="Neighbourhoods"
        title="Popular areas"
        action={
          <Link
            href="/listings"
            className="btn btn-ghost gap-2 rounded-lg text-[15px] font-semibold hover:bg-primary/10 hover:text-primary"
          >
            All areas
            <ArrowRight aria-hidden="true" size={18} />
          </Link>
        }
      />

      <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        {areas.map((area) => {
          const photo = areaPhotos[area.slug];

          return (
            <li key={area.slug}>
              <Link
                href={`/listings?area=${area.slug}`}
                className="group relative isolate flex h-56 items-end overflow-hidden rounded-2xl bg-brand-900 p-5 text-white outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary max-[520px]:h-44 max-[520px]:p-4 lg:h-64"
              >
                {photo && (
                  <Image
                    src={photo}
                    alt=""
                    fill
                    unoptimized
                    sizes="(min-width: 1024px) 30vw, 50vw"
                    className="-z-20 object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 bg-linear-to-t from-gray-950/80 via-gray-950/15 to-transparent"
                />
                <span>
                  <span className="block text-xl font-bold">{area.name}</span>
                  <span className="block text-sm text-white/85">
                    {numberFormat.format(area.verifiedHomes)} verified homes
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
