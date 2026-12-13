import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

// Once sign-in exists, signed-in buyers should see "Go to For You" here
// instead of "Get started".
export default function CtaBand() {
  return (
    <section
      aria-labelledby="cta-band-title"
      className="mx-auto w-[calc(100%-32px)] max-w-[1500px] pt-6 pb-20 max-[520px]:w-[calc(100%-20px)] max-[520px]:pb-12"
    >
      <div className="relative isolate flex flex-col gap-6 overflow-hidden rounded-3xl bg-linear-to-br from-brand-900 via-brand-700 to-brand-500 px-8 py-10 text-white md:flex-row md:items-center md:justify-between md:px-12 md:py-12 max-[520px]:px-6">
        <div
          aria-hidden="true"
          className="absolute -right-16 -bottom-28 -z-10 size-80 rounded-full bg-white/10"
        />
        <div>
          <h2
            id="cta-band-title"
            className="text-[clamp(24px,2.6vw,32px)] leading-tight font-extrabold tracking-[-0.5px]"
          >
            Ready to find your home?
          </h2>
          <p className="mt-2 text-white/85">
            Create a free account in under a minute.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/listings"
            className="btn rounded-lg border-white/60 bg-transparent px-5 text-white shadow-none hover:border-white hover:bg-white/10"
          >
            Browse homes
          </Link>
          <Link
            href="/register/buyer"
            className="btn gap-2 rounded-lg border-white bg-white px-5 text-brand-900 shadow-none hover:border-brand-50 hover:bg-brand-50"
          >
            Get started
            <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
