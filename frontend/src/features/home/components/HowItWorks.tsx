import { FilePenLine, MessageCircle, Search, Wallet } from 'lucide-react';

import SectionHeader from './SectionHeader';

// The buyer's journey on HomeBridge. The Why HomeBridge page has a longer,
// per-role version of these steps.
const steps = [
  {
    title: 'Find',
    description: 'Search verified homes and save the ones you like.',
    icon: Search,
  },
  {
    title: 'Talk',
    description: 'Chat with the agent and book a viewing.',
    icon: MessageCircle,
  },
  {
    title: 'Sign',
    description: 'Review the contract and sign it online.',
    icon: FilePenLine,
  },
  {
    title: 'Pay',
    description: 'Pay the deposit with Telebirr, CBE Birr or card.',
    icon: Wallet,
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="mx-auto w-[calc(100%-32px)] max-w-[1500px] scroll-mt-28 py-14 max-[520px]:w-[calc(100%-20px)] max-[520px]:py-10"
    >
      <SectionHeader
        id="how-it-works-title"
        eyebrow="How it works"
        title="From search to keys in four steps"
      />

      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ title, description, icon: StepIcon }, index) => (
          <li
            key={title}
            className="card relative border border-base-content/10 bg-base-100 p-6"
          >
            <span
              aria-hidden="true"
              className="absolute top-5 right-6 text-4xl font-extrabold text-base-content/10 tabular-nums"
            >
              {String(index + 1).padStart(2, '0')}
            </span>
            <span
              aria-hidden="true"
              className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"
            >
              <StepIcon size={20} />
            </span>
            <h3 className="mt-5 text-lg font-bold">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-base-content/70">
              {description}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
