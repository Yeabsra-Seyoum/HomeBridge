import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppFlexBox } from '@/components/Blocks/FlexBox';
import { Icon } from '@/components/ui/Icon';
import { assurances } from './datas/trustandsafety';

export default function TrustAndSafety() {
  return (
    <AppBox
      background="transparent"
      padding={0}
      className="bg-base-200 text-base-content"
    >
      <section
        id="trust-and-safety"
        className="mx-auto w-[calc(100%-32px)] max-w-[1500px] px-0 py-12 max-[520px]:w-[calc(100%-20px)]"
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
              className={`relative bg-base-200 p-5 sm:p-6 ${
                index > 0 ? 'border-t border-base-content/10' : ''
              } ${index % 2 === 1 ? 'sm:border-l' : ''} ${
                index >= 2 ? 'sm:border-t' : 'sm:border-t-0'
              } ${index % 3 !== 0 ? 'lg:border-l' : ''} ${
                index >= 3 ? 'lg:border-t' : 'lg:border-t-0'
              }`}
            >
              <AppFlexBox align="start" gap={3}>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                  <Icon name="shield" size={16} />
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{assurance.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-base-content/65">
                    {assurance.description}
                  </p>
                </div>
              </AppFlexBox>
            </article>
          ))}
        </AppBox>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr]">
          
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
              <Icon name="arrow-right" size={13} />
            </AppButton>
          </AppBox>

          <AppBox padding={4} background="transparent">
            <h3 className="text-sm font-bold">Tips for buyers</h3>
            <p className="mt-2 text-xs leading-relaxed text-base-content/65">
              Visit the property, verify ownership documents, confirm all fees,
              and seek independent advice before making any real payment.
            </p>
           
          </AppBox>
        </div>
      </section>
    </AppBox>
  );
}
