import { AppBox } from '@/components/Blocks/Box';
import { AppFlexBox } from '@/components/Blocks/FlexBox';
import { roleProcesses, statuses } from './datas/howitworks';

export default function HowItWorks() {
  return (
    <AppBox
      background="transparent"
      padding={0}
      className="bg-base-200 text-base-content"
    >
      <section
        id="how-it-works"
        className="mx-auto w-[calc(100%-32px)] max-w-[1500px] px-0 py-12 max-[520px]:w-[calc(100%-20px)]"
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

        <div className="grid  gap-4 lg:grid-cols-3">
          {roleProcesses.map((role) => (
            <AppBox
              key={role.number}
              padding={0}
              radius="lg"
              bordered
              className="overflow-hidden border-base-content/10 bg-base-200"
            >
              <AppFlexBox
                gap={3}
                className="border-b  border-base-content/10 px-4 py-4"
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
              className={`px-4 py-4 bg-base-200 ${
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
