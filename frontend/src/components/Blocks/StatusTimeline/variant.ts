import type { StatusTimelineStepState } from './types';

// responsive: vertical on phones, horizontal from the md breakpoint up.
export type StatusTimelineOrientation =
  'horizontal' | 'vertical' | 'responsive';

type OrientationClasses = {
  list: string;
  item: string;
  connector: string;
  text: string;
};

export const statusTimelineOrientationClasses: Record<
  StatusTimelineOrientation,
  OrientationClasses
> = {
  horizontal: {
    list: 'flex items-start',
    item: 'relative flex flex-1 flex-col items-center gap-2 text-center',
    connector:
      'absolute top-4 right-[calc(-50%+20px)] left-[calc(50%+20px)] h-0.5 rounded-full',
    text: 'max-w-28',
  },
  vertical: {
    list: 'flex flex-col',
    item: 'relative flex gap-3 pb-6 last:pb-0',
    connector:
      'absolute top-10 bottom-1 left-4 w-0.5 -translate-x-1/2 rounded-full',
    text: 'pt-1.5',
  },
  responsive: {
    list: 'flex flex-col md:flex-row md:items-start',
    item: 'relative flex gap-3 pb-6 last:pb-0 md:flex-1 md:flex-col md:items-center md:gap-2 md:pb-0 md:text-center',
    connector:
      'absolute top-10 bottom-1 left-4 w-0.5 -translate-x-1/2 rounded-full md:top-4 md:right-[calc(-50%+20px)] md:bottom-auto md:left-[calc(50%+20px)] md:h-0.5 md:w-auto md:translate-x-0',
    text: 'pt-1.5 md:max-w-28 md:pt-0',
  },
};

export const statusTimelineCircleClasses: Record<
  StatusTimelineStepState,
  string
> = {
  done: 'border-primary bg-primary text-primary-content',
  current: 'border-primary bg-base-100 text-primary ring-4 ring-primary/15',
  upcoming: 'border-base-content/20 bg-base-100 text-base-content/50',
  cancelled: 'border-error bg-error text-error-content',
};

export const statusTimelineLabelClasses: Record<
  StatusTimelineStepState,
  string
> = {
  done: 'font-semibold text-base-content',
  current: 'font-semibold text-primary',
  upcoming: 'text-base-content/55',
  cancelled: 'font-semibold text-error',
};

export const statusTimelineStateText: Record<StatusTimelineStepState, string> =
  {
    done: 'Done',
    current: 'Current step',
    upcoming: 'Not started',
    cancelled: 'Cancelled',
  };
