import Link from 'next/link';

const exploreLinks = [
  { label: 'Browse Properties', href: '/listings' },
  { label: 'Residential', href: '/listings?ptype=Apartment' },
  { label: 'Commercial', href: '/listings?ptype=Commercial' },
  { label: 'Off-Plan Projects', href: '/listings?status=off_plan' },
  { label: 'Neighborhoods', href: '/listings' },
];

const platformLinks = [
  { label: 'About Us', href: '/about' },
  { label: 'How It Works', href: '/how-it-works' },
  { label: 'Compare Properties', href: '/compare' },
  { label: 'FAQ', href: '/faq' },
];

const agencyLinks = [
  { label: 'Partner With Us', href: '/partners' },
  { label: 'Register Your Agency', href: '/register/company' },
  { label: 'Sign In', href: '/login' },
];

export default function Footer() {
  return (
    <footer className="mt-auto w-full border-t border-base-content/10 bg-base-100 text-base-content transition-colors">
      <div className="mx-auto max-w-[1500px] px-8 py-14 max-[1160px]:px-5 max-[520px]:px-4">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-12">
          <div className="flex flex-col gap-4">
            <Link
              href="/"
              className="inline-flex w-fit items-center text-[26px] font-extrabold leading-none tracking-[-1.2px] text-base-content no-underline"
              aria-label="HomeBridge home"
            >
              <span>Home</span>
              <span className="text-[#1877e8]">Bridge</span>
            </Link>
            <p className="max-w-[300px] text-sm leading-relaxed text-base-content/70">
              Verified real estate, 3D tours, and transparent closing in Ethiopia.
            </p>
            <p className="text-sm text-base-content/65">
              Addis Ababa, Ethiopia ·{' '}
              <a
                href="mailto:support@homebridge.et"
                className="text-base-content/65 no-underline hover:text-primary"
              >
                support@homebridge.et
              </a>
            </p>
          </div>

          <FooterColumn title="Explore" links={exploreLinks} />
          <FooterColumn title="Platform" links={platformLinks} />
          <FooterColumn title="For Agencies" links={agencyLinks} />
        </div>
      </div>

      <div className="border-t border-base-content/10 px-8 py-4 max-[520px]:px-4">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 text-xs text-base-content/60">
          <p>© 2026 HomeBridge. All rights reserved.</p>
          <p>
            <Link href="/terms" className="no-underline hover:text-primary">
              Terms of Service
            </Link>
            {' · '}
            <Link href="/privacy" className="no-underline hover:text-primary">
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ label: string; href: string }>;
}) {
  return (
    <div className="flex flex-col gap-5">
      <h3 className="text-xs font-semibold uppercase tracking-widest text-base-content/50">
        {title}
      </h3>
      <ul className="flex flex-col gap-3">
        {links.map(({ label, href }) => (
          <li key={`${label}-${href}`}>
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
  );
}