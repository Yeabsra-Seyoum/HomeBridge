import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'How It Works | HomeBridge',
};

const buyerSteps = [
  ['Browse & Filter', 'Explore verified listings and narrow your search by location, price, property type, and more.'],
  ['Compare Side-by-Side as a Guest', 'Add up to four properties to compare the details that matter without creating an account.'],
  ['Save & Tour after Sign-In', 'Create an account to save homes, request tours, and keep your conversations in one place.'],
  ['Close Safely', 'Review documents, confirm fees, and complete your due diligence before any payment.'],
];

const agencySteps = [
  ['Create an Agency Account', 'Register your real estate company and provide the required business details.'],
  ['List Properties', 'Add complete property details, pricing, media, and supporting information.'],
  ['Go Live After Review', 'Your listings are reviewed before they become visible to serious buyers.'],
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1100px] py-14 max-[520px]:w-[calc(100%-20px)]">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">How it works</p>
        <h1 className="mt-3 text-[clamp(30px,5vw,48px)] font-extrabold tracking-tight">
          A clearer path from discovery to closing.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-base-content/65">
          HomeBridge keeps buyers and real estate companies on a transparent, structured journey.
        </p>
      </header>

      <section className="mt-12">
        <h2 className="text-2xl font-bold">For Buyers</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {buyerSteps.map(([title, description], index) => (
            <article key={title} className="rounded-2xl border border-base-content/10 bg-base-200 p-5">
              <span className="text-xs font-bold text-primary">0{index + 1}</span>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-base-content/65">{description}</p>
            </article>
          ))}
        </div>
        <Link href="/listings" className="btn btn-primary mt-6 rounded-xl">
          Browse listings
        </Link>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold">For Real Estate Companies</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {agencySteps.map(([title, description], index) => (
            <article key={title} className="rounded-2xl border border-base-content/10 bg-base-200 p-5">
              <span className="text-xs font-bold text-primary">0{index + 1}</span>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-base-content/65">{description}</p>
            </article>
          ))}
        </div>
        <Link href="/register/company" className="btn btn-outline mt-6 rounded-xl">
          Register your agency
        </Link>
      </section>
    </div>
  );
}
