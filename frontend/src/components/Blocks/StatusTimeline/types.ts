import type { ReactNode } from 'react';

import type { StatusTimelineOrientation } from './variant';

export type StatusTimelineStep = {
  label: ReactNode;
  // Small text under the label, for example a date or "Your action".
  subLabel?: ReactNode;
};

export type AppStatusTimelineProps = {
  steps: StatusTimelineStep[];
  // Index of the current step, from 0. Steps before it show as done.
  // Pass steps.length when every step is done.
  current: number;
  // The current step turns red with an ×, and the steps after it stay grey.
  cancelled?: boolean;
  orientation?: StatusTimelineOrientation;
  className?: string;
  'aria-label'?: string;
};

export type StatusTimelineStepState =
  'done' | 'current' | 'upcoming' | 'cancelled';
