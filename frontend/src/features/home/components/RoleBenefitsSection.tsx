import Link from 'next/link';
import { ShieldCheck, Building2, UserPlus, LogIn, ArrowRight } from 'lucide-react';

function CheckItem({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-3 text-[14px] text-base-content/70">
      <span className="mt-0.5 shrink-0 text-[#1877e8]">
        <svg
          aria-hidden="true"
          width={16}
          height={16}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>
      {text}
    </li>
  );
}

const BUYER_BENEFITS = [
  'Full title deed & ownership verification reports',
  'Side-by-side comparison of up to 4 properties',
  'Save unlimited searches & instant listing alerts',
  'Direct secure messaging & milestone-based contracts',
] as const;

const SELLER_BENEFITS = [
  'Earn a "Verified" badge to build instant buyer trust',
  'Showcase listings to active, high-intent buyers in Ethiopia',
  'Manage buyer inquiries and viewings in one place',
  'Transparent digital contracts & milestone payment tracking',
] as const;

export default function RoleBenefitsSection() {
  return (
    <section className="bg-base-200 py-16 max-[520px]:py-10">
      <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] max-[520px]:w-[calc(100%-20px)]">

        {/* Section header */}
        <div className="mb-10 flex flex-col gap-3 max-[520px]:mb-7">
          <h2 className="text-[clamp(22px,3vw,32px)] font-extrabold tracking-tight text-base-content">
            Get started on HomeBridge
          </h2>
          <p className="max-w-[460px] text-[15px] leading-relaxed text-base-content/60">
            Whether you&apos;re searching for a home or listing a property,
            everything you need is in one verified platform.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          {/* ── Card 1: Buyers & Renters ── */}
          <div className="group flex flex-col gap-7 rounded-2xl border border-base-content/10 bg-base-100 p-8 transition-colors duration-200 hover:border-[#1877e8]/50 hover:bg-base-200/40 max-[520px]:p-6">

            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#1877e8]/20 bg-[#1877e8]/8 px-3.5 py-1.5 text-[12px] font-semibold text-[#1877e8]">
              <ShieldCheck size={13} strokeWidth={2} />
              For Home Buyers &amp; Renters
            </span>

            <h3 className="text-[clamp(20px,2.5vw,26px)] font-extrabold leading-snug tracking-tight text-base-content transition-colors duration-200 group-hover:text-[#1877e8]">
              Find and verify your next home with confidence
            </h3>

            <ul className="flex flex-col gap-3">
              {BUYER_BENEFITS.map((item) => (
                <CheckItem key={item} text={item} />
              ))}
            </ul>

            <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/register/buyer"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#1877e8] bg-[#1877e8] px-5 text-[14px] font-semibold text-white no-underline shadow-none transition-colors hover:border-[#1267ca] hover:bg-[#1267ca]"
              >
                <UserPlus size={15} strokeWidth={2} />
                Register as Buyer
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-base-content/15 bg-transparent px-5 text-[14px] font-semibold text-base-content no-underline transition-colors hover:border-base-content/25 hover:bg-base-200"
              >
                <LogIn size={15} strokeWidth={2} />
                Sign In
              </Link>
            </div>
          </div>

          {/* ── Card 2: Sellers & Real Estate ── */}
          <div className="group flex flex-col gap-7 rounded-2xl border border-base-content/10 bg-base-100 p-8 transition-colors duration-200 hover:border-[#1877e8]/50 hover:bg-base-200/40 max-[520px]:p-6">

            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#1877e8]/20 bg-[#1877e8]/8 px-3.5 py-1.5 text-[12px] font-semibold text-[#1877e8]">
              <Building2 size={13} strokeWidth={2} />
              For Property Owners &amp; Real Estate
            </span>

            <h3 className="text-[clamp(20px,2.5vw,26px)] font-extrabold leading-snug tracking-tight text-base-content transition-colors duration-200 group-hover:text-[#1877e8]">
              List verified properties and close deals faster
            </h3>

            <ul className="flex flex-col gap-3">
              {SELLER_BENEFITS.map((item) => (
                <CheckItem key={item} text={item} />
              ))}
            </ul>

            <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login?role=seller"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#1877e8] bg-[#1877e8] px-5 text-[14px] font-semibold text-white no-underline shadow-none transition-colors hover:border-[#1267ca] hover:bg-[#1267ca]"
              >
                <ArrowRight size={15} strokeWidth={2} />
                Start Selling
              </Link>
              <Link
                href="/login?role=seller"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-base-content/15 bg-transparent px-5 text-[14px] font-semibold text-base-content no-underline transition-colors hover:border-base-content/25 hover:bg-base-200"
              >
                <LogIn size={15} strokeWidth={2} />
                Seller Sign In
              </Link>
            </div>
          </div>

        </div>

        <p className="mt-6 text-center text-[12px] text-base-content/40">
          No credit card required · Cancel or delete your account anytime
        </p>

      </div>
    </section>
  );
}
