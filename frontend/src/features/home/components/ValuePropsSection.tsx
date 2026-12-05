import Link from 'next/link';
import { ShieldCheck, GitCompareArrows, Lock, ArrowRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface ValueProp {
  icon: LucideIcon;
  title: string;
  description: string;
  href?: string;
  linkLabel?: string;
}

const VALUE_PROPS: ValueProp[] = [
  {
    icon: ShieldCheck,
    title: '100% Verified Listings',
    description:
      'Title deeds and ownership documents are audited by our legal team before any property goes live on the platform.',
  },
  {
    icon: GitCompareArrows,
    title: 'Smart Side-by-Side Compare',
    description:
      'Compare up to 4 properties on price per sqm, amenities, and neighbourhood metrics to make a confident, data-backed decision.',
    href: '/compare',
    linkLabel: 'Try Compare',
  },
  {
    icon: Lock,
    title: 'Secure Transactions',
    description:
      'Transparent contracts, milestone-based payment tracking, and safe Ethiopian payment workflows built for local regulation.',
  },
];

export default function ValuePropsSection() {
  return (
    <section className="bg-base-200 py-16 max-[520px]:py-10">
      <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] max-[520px]:w-[calc(100%-20px)]">

        {/* Section header */}
        <div className="mb-10 flex flex-col gap-3 max-[520px]:mb-7">
          <h2 className="text-[clamp(24px,3.5vw,34px)] font-extrabold tracking-tight text-base-content">
            Why HomeBridge?
          </h2>
          <p className="max-w-[500px] text-[15px] leading-relaxed text-base-content/60">
            Built ground-up for the Ethiopian market, with safeguards no other platform offers.
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {VALUE_PROPS.map(({ icon: PropIcon, title, description, href, linkLabel }) => (
            <div
              key={title}
              className="group flex flex-col gap-5 rounded-xl border border-base-content/10
                bg-base-100 p-7 transition-colors duration-200
                hover:border-primary/40 hover:bg-base-200/40"
            >
              {/* Icon container — uses semantic primary token */}
              <span className="grid size-12 place-items-center rounded-xl
                border border-primary/20 bg-primary/8 text-primary">
                <PropIcon size={22} strokeWidth={1.75} />
              </span>

              <div className="flex flex-col gap-2">
                <h3 className="text-[17px] font-semibold leading-snug text-base-content
                  transition-colors duration-200 group-hover:text-primary">
                  {title}
                </h3>
                <p className="text-[14px] leading-relaxed text-base-content/60">
                  {description}
                </p>
              </div>

              {href && linkLabel && (
                <Link
                  href={href}
                  className="mt-auto inline-flex items-center gap-1.5 text-[13px]
                    font-semibold text-primary no-underline transition-all hover:gap-2.5"
                >
                  {linkLabel}
                  <ArrowRight
                    size={14}
                    strokeWidth={2.25}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
              )}
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
