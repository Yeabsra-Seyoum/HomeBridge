import { AppBox } from '@/components/Blocks/Box';
import { AppFlexBox } from '@/components/Blocks/FlexBox';

const roleProcesses = [
  {
    number: '01',
    title: 'For buyers',
    steps: [
      'Register an account',
      'Explore approved listings',
      'Compare up to four homes',
      'Chat, agree, and create a contract',
    ],
  },
  {
    number: '02',
    title: 'For companies',
    steps: [
      'Register the company',
      'Submit details for verification',
      'Publish listings for review',
      'Manage agents, chats, and contracts',
    ],
  },
  {
    number: '03',
    title: 'For agents',
    steps: [
      'Register through a company',
      'Complete identity verification',
      'Manage assigned listings',
      'Chat, contract, and log simulated payment',
    ],
  },
];

const statuses = [
  {
    title: 'Pending',
    description: 'Still being reviewed.',
    indicator: 'bg-warning',
  },
  {
    title: 'Approved',
    description: 'Verified and ready to use.',
    indicator: 'bg-success',
  },
  {
    title: 'Rejected',
    description: 'Needs correction or does not meet requirements.',
    indicator: 'bg-error',
  },
];

export default function HowItWorks() {
  return (
    <AppBox
      background="transparent"
      padding={0}
      className="bg-base-200 text-base-content"
    >
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12"
      >
        <div className="mb-6">
          <h2 className="text-[clamp(22px,3vw,30px)] font-extrabold uppercase tracking-tight">
            How it works
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-base-content/65">
            From registration to a simulated payment record, each role follows a
            visible, structured process.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {roleProcesses.map((role) => (
            <AppBox
              key={role.number}
              padding={0}
              radius="lg"
              bordered
              className="overflow-hidden border-base-content/10 bg-base-100"
            >
              <AppFlexBox
                gap={3}
                className="border-b border-base-content/10 px-4 py-4"
              >
                <span className="text-[10px] font-semibold tracking-[0.16em] text-primary">
                  {role.number}
                </span>
                <h3 className="text-sm font-bold">{role.title}</h3>
              </AppFlexBox>

              <ol className="px-4 py-1">
                {role.steps.map((step, index) => (
                  <li key={step}>
                    <AppFlexBox
                      gap={3}
                      className={`min-h-10 py-2.5 ${
                        index < role.steps.length - 1
                          ? 'border-b border-base-content/10'
                          : ''
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="size-3 shrink-0 rounded-full bg-primary/15"
                      />
                      <span className="text-xs leading-relaxed text-base-content/70">
                        {step}
                      </span>
                    </AppFlexBox>
                  </li>
                ))}
              </ol>
            </AppBox>
          ))}
        </div>

        <AppBox
          padding={0}
          radius="lg"
          bordered
          className="mt-4 grid overflow-hidden border-base-content/10 bg-base-100 sm:grid-cols-3"
        >
          {statuses.map((status, index) => (
            <AppFlexBox
              key={status.title}
              align="start"
              gap={3}
              className={`px-4 py-4 ${
                index > 0
                  ? 'border-t border-base-content/10 sm:border-l sm:border-t-0'
                  : ''
              }`}
            >
              <span
                aria-hidden="true"
                className={`mt-1.5 size-2 shrink-0 rounded-full ${status.indicator}`}
              />
              <div>
                <h3 className="text-xs font-bold">{status.title}</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-base-content/60">
                  {status.description}
                </p>
              </div>
            </AppFlexBox>
          ))}
        </AppBox>
      </section>
    </AppBox>
  );
}
