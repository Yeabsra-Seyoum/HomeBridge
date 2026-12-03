import { Check } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import type { StepState, StepperProps } from './types';
import { stepCircleClasses, stepLabelClasses } from './variants';

export type { StepperProps } from './types';

function stateOf(index: number, current: number): StepState {
  if (index < current) return 'done';
  return index === current ? 'current' : 'upcoming';
}

// Account → Verify → Preferences progress. Done steps are filled with a
// check, the current one has a ring, and the line turns blue once passed.
export function Stepper({
  steps,
  shortSteps,
  current,
  className,
}: StepperProps): ReactNode {
  return (
    <ol
      className={`flex w-full items-center gap-2 ${className ?? ''}`}
      aria-label={`Step ${current + 1} of ${steps.length}`}
    >
      {steps.map((label, index) => {
        const state = stateOf(index, current);
        return (
          <Fragment key={label}>
            {index > 0 && (
              <li
                aria-hidden
                className={`h-0.5 min-w-4 flex-1 rounded-full ${
                  index <= current ? 'bg-primary' : 'bg-base-300'
                }`}
              />
            )}
            <li
              className="flex shrink-0 items-center gap-2"
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <span
                className={`grid size-6 place-items-center rounded-full border text-xs font-semibold ${stepCircleClasses[state]}`}
              >
                {state === 'done' ? (
                  <Check size={14} strokeWidth={3} aria-hidden />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={`text-[13px] font-medium ${stepLabelClasses[state]}`}
              >
                {shortSteps?.[index] ? (
                  <>
                    <span className="sm:hidden">{shortSteps[index]}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </>
                ) : (
                  label
                )}
                {state === 'done' && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
