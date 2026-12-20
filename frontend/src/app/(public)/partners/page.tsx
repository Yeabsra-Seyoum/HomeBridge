import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'For Agencies | HomeBridge',
};

const values = [
  ['Verified agency badge', 'Build trust with buyers through a visible agency verification process.'],
  ['Structured listing management', 'Keep property details, pricing, media, and review status organised in one place.'],
  ['Transparent buyer inquiries', 'Receive and manage buyer conversations without losing the context of the property.'],
];

export default function PartnersPage() {
  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1100px] py-14 max-[520px]:w-[calc(100%-20px)]">
      <section className="rounded-3xl border border-base-content/10 bg-base-200 px-6 py-12 sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">For agencies</p>
        <h1 className="mt-4 max-w-3xl text-[clamp(30px,5vw,52px)] font-extrabold tracking-tight">
          List your properties where serious buyers compare and decide.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-base-content/65">
          HomeBridge gives real estate companies a clearer way to present verified properties and connect with informed buyers.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/register/company" className="btn btn-primary rounded-xl">
            Register a Company
          </Link>
          <Link href="/register/agent" className="btn btn-outline rounded-xl">
            Join as an Agent
          </Link>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-base-content/65">
          Independent or solo agents should choose &ldquo;Register a
          Company&rdquo; and register their one-person agency.
        </p>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        {values.map(([title, description]) => (
          <article key={title} className="rounded-2xl border border-base-content/10 p-5">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-base-content/65">{description}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
