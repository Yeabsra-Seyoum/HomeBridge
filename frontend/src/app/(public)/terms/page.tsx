import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service | HomeBridge',
};

export default function TermsPage() {
  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[800px] py-14 max-[520px]:w-[calc(100%-20px)]">
      <h1 className="text-[clamp(30px,5vw,48px)] font-extrabold tracking-tight">Terms of Service</h1>
      <p className="mt-5 text-base leading-relaxed text-base-content/65">
        HomeBridge provides a property discovery platform. Listings, agency information, and platform features are provided for general information and do not replace independent legal, financial, or property due diligence.
      </p>
      <p className="mt-4 text-sm leading-relaxed text-base-content/60">
        Full terms will be published before the platform launches commercial transactions.
      </p>
    </div>
  );
}
