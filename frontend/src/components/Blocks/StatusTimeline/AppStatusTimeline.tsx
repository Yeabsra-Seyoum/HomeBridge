import type { ReactNode } from 'react';

import { Icon } from '../../ui/Icon';

import type { AppStatusTimelineProps, StatusTimelineStepState } from './types';

import {
  statusTimelineCircleClasses,
  statusTimelineLabelClasses,
  statusTimelineOrientationClasses,
  statusTimelineStateText,
} from './variant';

export type {
  AppStatusTimelineProps,
  StatusTimelineStep,
  StatusTimelineStepState,
} from './types';

export type { StatusTimelineOrientation } from './variant';

function stepState(
  index: number,
  current: number,
  cancelled: boolean,
): StatusTimelineStepState {
  if (index < current) return 'done';
  if (index === current) return cancelled ? 'cancelled' : 'current';
  return 'upcoming';
}

export function AppStatusTimeline(props: AppStatusTimelineProps): ReactNode {
  const {
    steps,
    current,
    cancelled = false,
    orientation = 'horizontal',
    className,
    'aria-label': ariaLabel = 'Progress',
  } = props;
  const layout = statusTimelineOrientationClasses[orientation];

  return (
    <ol
      aria-label={ariaLabel}
      className={[layout.list, className].filter(Boolean).join(' ')}
    >
      {steps.map((step, index) => {
        const state = stepState(index, current, cancelled);
        const isLast = index === steps.length - 1;

        return (
          <li
            key={index}
            className={layout.item}
            aria-current={
              state === 'current' || state === 'cancelled' ? 'step' : undefined
            }
          >
            {!isLast && (
              <span
                aria-hidden="true"
                className={`${layout.connector} ${
                  index < current ? 'bg-primary' : 'bg-base-content/15'
                }`}
              />
            )}

            <span
              aria-hidden="true"
              className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${statusTimelineCircleClasses[state]}`}
            >
              {state === 'done' ? (
                <Icon name="check" size={16} />
              ) : state === 'cancelled' ? (
                <Icon name="close" size={16} />
              ) : (
                index + 1
              )}
            </span>

            <span className={`grid gap-0.5 ${layout.text}`}>
              <span
                className={`text-[13px] leading-tight ${statusTimelineLabelClasses[state]}`}
              >
                {step.label}
                <span className="sr-only">
                  {` (${statusTimelineStateText[state]})`}
                </span>
              </span>
              {step.subLabel && (
                <span className="text-xs leading-tight text-base-content/60">
                  {step.subLabel}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
