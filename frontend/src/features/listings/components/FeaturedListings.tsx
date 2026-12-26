import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import type { ListingCardData } from '../types/listing';
import ListingCard from './ListingCard';

export default function FeaturedListings({
  listings,
}: {
  // null: they could not be loaded.
  listings: ListingCardData[] | null;
}) {
  return (
    <section
      aria-labelledby="featured-listings-title"
      className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-16 max-[520px]:w-[calc(100%-20px)] max-[520px]:py-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">
            Verified homes
          </p>
          <h2
            id="featured-listings-title"
            className="mt-2 text-[clamp(28px,3.2vw,40px)] font-extrabold leading-tight tracking-[-1px]"
          >
            Recently verified in Addis Ababa
          </h2>
          <p className="mt-2 max-w-xl text-base-content/70">
            Every listing here comes from an approved company and was checked by
            HomeBridge before going live.
          </p>
        </div>
        <Link
          href="/listings"
          className="btn btn-ghost gap-2 rounded-lg text-[15px] font-semibold hover:bg-primary/10 hover:text-primary"
        >
          See all homes
          <Icon name="arrow-right" size={18} />
        </Link>
      </div>

      {listings && listings.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <div className="card mt-8 border border-dashed border-base-content/20 bg-base-200 p-10 text-center text-base-content/70">
          {listings
            ? 'No verified homes yet. Check back soon.'
            : 'We couldn’t load homes right now. Try again in a moment.'}
        </div>
      )}
    </section>
  );
}
