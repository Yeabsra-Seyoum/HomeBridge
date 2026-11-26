import { ArrowRight, ShieldCheck } from 'lucide-react';

import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppFlexBox } from '@/components/Blocks/FlexBox';

const assurances = [
  {
    title: 'Verified companies',
    description: 'Company information is checked before approval.',
  },
  {
    title: 'Verified agents',
    description: 'Agent identity and company relationship are reviewed.',
  },
  {
    title: 'Reviewed listings',
    description: 'Property details pass a review before going live.',
  },
  {
    title: 'Standard pricing',
    description: 'Price per m² supports clearer property comparison.',
  },
  {
    title: 'Protected contracts',
    description: 'A hash check can show if a contract file was changed.',
  },
  {
    title: 'Logged payments',
    description:
      'Simulated payment activity is kept in the transaction record.',
  },
];

export default function TrustAndSafety() {
  return (
    <AppBox
      background="transparent"
      padding={0}
      className="bg-base-200 text-base-content"
    >
      <section
        id="trust-and-safety"
        className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12"
      >
        <div className="mb-7 max-w-xl">
          <h2 className="text-[clamp(22px,3vw,30px)] font-extrabold uppercase tracking-tight">
            Trust &amp; Safety
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-base-content/65">
            Verification does not replace your own due diligence, but it gives
            you a clearer, more traceable place to begin.
          </p>
        </div>

        <AppBox
          padding={0}
          radius="sm"
          bordered
          className="grid overflow-hidden border-base-content/10 bg-base-100 sm:grid-cols-2 lg:grid-cols-3"
        >
          {assurances.map((assurance, index) => (
            <article
              key={assurance.title}
              className={`relative p-5 sm:p-6 ${
                index > 0 ? 'border-t border-base-content/10' : ''
              } ${index % 2 === 1 ? 'sm:border-l' : ''} ${
                index >= 2 ? 'sm:border-t' : 'sm:border-t-0'
              } ${index % 3 !== 0 ? 'lg:border-l' : ''} ${
                index >= 3 ? 'lg:border-t' : 'lg:border-t-0'
              }`}
            >
              <AppFlexBox align="start" gap={3}>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                  <ShieldCheck size={16} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{assurance.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-base-content/65">
                    {assurance.description}
                  </p>
                </div>
              </AppFlexBox>
              <span className="absolute right-4 bottom-3 text-[9px] font-medium tracking-wide text-base-content/40">
                {String(index + 1).padStart(2, '0')}
              </span>
            </article>
          ))}
        </AppBox>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr]">
          <AppBox padding={6} radius="lg" className="bg-primary/10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
              Prototype notice
            </p>
            <h3 className="mt-4 text-base font-bold">
              Know what this version can and cannot do.
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-base-content/70">
              Payments are simulated, and signatures are not legally certified.
              Do not treat the prototype as a substitute for financial, legal,
              or property advice.
            </p>
          </AppBox>

          <AppBox padding={4} background="transparent">
            <h3 className="text-sm font-bold">Data protection</h3>
            <p className="mt-2 text-xs leading-relaxed text-base-content/65">
              Share only the information needed for verification. Keep passwords
              private and review documents before sending them.
            </p>
            <AppButton
              href="mailto:homebridge@gmail.com"
              variant="secondary"
              size="sm"
              className="mt-3"
            >
              Report a problem
              <ArrowRight size={13} aria-hidden="true" />
            </AppButton>
          </AppBox>

          <AppBox padding={4} background="transparent">
            <h3 className="text-sm font-bold">Tips for buyers</h3>
            <p className="mt-2 text-xs leading-relaxed text-base-content/65">
              Visit the property, verify ownership documents, confirm all fees,
              and seek independent advice before making any real payment.
            </p>
            <p className="mt-3 text-[9px] font-semibold uppercase tracking-[0.12em] text-primary/80">
              Report feature to be decided
            </p>
          </AppBox>
        </div>
      </section>
    </AppBox>
  );
}
