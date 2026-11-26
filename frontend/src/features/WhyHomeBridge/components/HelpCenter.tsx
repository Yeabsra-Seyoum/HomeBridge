import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppFlexBox } from '@/components/Blocks/FlexBox';

const questions = [
  {
    question: 'What does Pending or Rejected mean for an account?',
    answer:
      'Pending means the account is still being reviewed. Rejected means it needs correction or does not meet the current requirements.',
  },
  {
    question: 'Why is a listing hidden?',
    answer:
      'A listing may be hidden while it is being reviewed or if details need to be corrected before it can be shown.',
  },
  {
    question: 'Why can I compare only four listings?',
    answer:
      'The comparison tool supports up to four properties at a time so you can review their details side by side.',
  },
  {
    question: 'What is the contract integrity check?',
    answer:
      'It checks whether a contract file has changed since it was recorded. It does not confirm that the contract is legally valid.',
  },
  {
    question: 'Are payments real?',
    answer:
      'No. Payments in this prototype are simulated and do not transfer real money.',
  },
  {
    question: 'Are signatures legally binding?',
    answer:
      'Signatures in this prototype are not legally certified. Do not rely on them as a substitute for legal advice or a formal signing process.',
  },
];

export default function HelpCenter() {
  return (
    <AppBox
      background="transparent"
      padding={0}
      className="bg-base-100 text-base-content"
    >
      <section
        id="help-center"
        className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:px-12"
      >
        <div>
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
