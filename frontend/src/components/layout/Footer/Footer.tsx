'use client';

import Link from 'next/link';
import { Send } from 'lucide-react';
import { useState, type ReactNode } from 'react';

type IconName = 'x' | 'facebook' | 'instagram' | 'linkedin';

function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    x: <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622Zm-1.161 17.52h1.833L7.084 4.126H5.117z" />,
    facebook: <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073c0 6.027 4.388 11.023 10.125 11.927v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.696 4.533-4.696 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.885v2.268h3.328l-.532 3.49h-2.796v8.437C19.612 23.096 24 18.1 24 12.073z" />,
    instagram: <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />,
    linkedin: <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />,
  };

  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      {paths[name]}
    </svg>
  );
}

function SocialIcon({ label, href, name }: { label: string; href: string; name: IconName }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="grid size-9 place-items-center rounded-lg border border-base-content/15 text-base-content/60 transition-colors duration-150 hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
    >
      <Icon name={name} size={16} />
    </a>
  );
}

const companyLinks = [
  { label: 'About Us', href: '/about' },
  { label: 'Careers', href: '/careers' },
  { label: 'Press', href: '/press' },
  { label: 'Blog', href: '/blog' },
  { label: 'Partners', href: '/partners' },
];

const exploreLinks = [
  { label: 'Browse Properties', href: '/listings' },
  { label: 'Residential', href: '/listings?type=residential' },
  { label: 'Commercial', href: '/listings?type=commercial' },
  { label: 'Off-Plan Projects', href: '/listings?type=off-plan' },
  { label: 'Neighborhoods', href: '/neighborhoods' },
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
    setEmail('');
  };

  return (
    <footer className="mt-auto w-full border-t border-base-content/10 bg-base-100 text-base-content transition-colors">
      {/* ── Main 4-Column Navigation & Newsletter ── */}
      <div className="mx-auto max-w-[1500px] px-8 py-14 max-[1160px]:px-5 max-[520px]:px-4">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">

          {/* Column 1: Brand & Tagline only */}
          <div className="flex flex-col gap-4">
            <Link
              href="/"
              className="inline-flex w-fit items-center text-[26px] font-extrabold leading-none tracking-[-1.2px] text-base-content no-underline"
              aria-label="HomeBridge home"
            >
              <span>Home</span>
              <span className="text-[#1877e8]">Bridge</span>
            </Link>

            <p className="max-w-[260px] text-sm leading-relaxed text-base-content/70">
              Revolutionizing Ethiopian Real Estate.{' '}
              <span className="font-semibold text-base-content">Buy. Sell. Rent. Trust.</span>
            </p>
          </div>

          {/* Column 2: Company */}
          <div className="flex flex-col gap-5">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-base-content/50">
              Company
            </h3>
            <ul className="flex flex-col gap-3">
              {companyLinks.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-base-content/80 no-underline transition-colors duration-150 hover:text-primary"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Explore */}
          <div className="flex flex-col gap-5">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-base-content/50">
              Explore
            </h3>
            <ul className="flex flex-col gap-3">
              {exploreLinks.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-base-content/80 no-underline transition-colors duration-150 hover:text-primary"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Newsletter & Socials */}
          <div className="flex flex-col gap-5">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-base-content/50">
              Subscribe for Updates
            </h3>

            <p className="text-sm leading-relaxed text-base-content/70">
              Get the latest property listings and market insights in Ethiopia.
            </p>

            {submitted ? (
              <p className="rounded-lg bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
                You're subscribed — we'll be in touch!
              </p>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-2.5" noValidate>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  aria-label="Email address for newsletter"
                  required
                  className="input input-bordered w-full rounded-lg border border-base-content/20 bg-base-100 px-4 py-2.5 text-sm text-base-content placeholder:text-base-content/40 focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="btn btn-primary flex h-[42px] min-h-0 w-full items-center justify-center gap-2 rounded-lg border border-[#1877e8] bg-[#1877e8] text-sm font-semibold text-white shadow-none transition-colors hover:border-[#1267ca] hover:bg-[#1267ca]"
                >
                  <Send size={15} strokeWidth={2} />
                  Subscribe
                </button>
              </form>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <SocialIcon label="Follow us on X (Twitter)" href="https://x.com/homebridgeET" name="x" />
              <SocialIcon label="Follow us on Facebook" href="https://facebook.com/homebridgeET" name="facebook" />
              <SocialIcon label="Follow us on Instagram" href="https://instagram.com/homebridgeET" name="instagram" />
              <SocialIcon label="Connect on LinkedIn" href="https://linkedin.com/company/homebridgeET" name="linkedin" />
            </div>
          </div>

        </div>
      </div>

      {/* ── Bottom Centered Copyright Bar (DaisyUI Style) ── */}
      <div className="footer footer-center border-t border-base-content/10 bg-base-100 px-6 py-4 text-xs text-base-content/60">
        <aside>
          <p>Copyright © {new Date().getFullYear()} - All rights reserved by HomeBridge PLC. Addis Ababa, Ethiopia.</p>
        </aside>
      </div>
    </footer>
  );
}