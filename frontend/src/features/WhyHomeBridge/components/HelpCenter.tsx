import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppFlexBox } from '@/components/Blocks/FlexBox';
import { questions } from './datas/helpcenter';

export default function HelpCenter() {
  return (
    <AppBox
      background="transparent"
      padding={0}
      className="bg-base-100 text-base-content"
    >
      <section
        id="help-center"
        className="mx-auto grid w-[calc(100%-32px)] max-w-[1500px] gap-8 px-0 py-12 max-[520px]:w-[calc(100%-20px)] lg:grid-cols-[0.8fr_1.2fr] lg:gap-12"
      >
        <div >
          <h2 className="text-[clamp(22px,3vw,30px)] font-extrabold uppercase tracking-tight">
            Help Center
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-base-content/65">
            Quick explanations for common questions about reviews, listings,
            comparison, contracts, and this prototype.
          </p>

          <AppBox radius="lg" className="mt-5 bg-base-200">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
              Need more help?
            </p>
            <h3 className="mt-3 text-sm font-bold">
              Contact the HomeBridge team
            </h3>
            <AppButton
              href="mailto:homebridge@gmail.com"
              variant="secondary"
              size="sm"
              className="mt-2"
            >
              homebridge@gmail.com
            </AppButton>
          </AppBox>
        </div>

        <div>
          {questions.map(({ question, answer }, index) => (
            <details
              key={question}
              className="group border-b border-base-content/10"
            >
              <summary className="list-none cursor-pointer py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                <AppFlexBox justify="between" gap={4}>
                  <AppFlexBox align="start" gap={4}>
                    <span className="shrink-0 pt-0.5 text-[10px] font-semibold tracking-wide text-primary">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-semibold">{question}</span>
                  </AppFlexBox>
                  <span
                    aria-hidden="true"
                    className="grid size-6 shrink-0 place-items-center rounded-full border border-base-content/15 text-base-content/65 transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </AppFlexBox>
              </summary>
              <p className="pb-4 pl-8 text-sm leading-relaxed text-base-content/65">
                {answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </AppBox>
  );
}
