import type { StepState } from './types';

export const stepCircleClasses: Record<StepState, string> = {
  done: 'border-primary bg-primary text-primary-content',
  current: 'border-primary bg-base-100 text-primary ring-4 ring-primary/15',
  upcoming: 'border-base-300 bg-base-100 text-base-content/50',
};

export const stepLabelClasses: Record<StepState, string> = {
  done: 'text-base-content',
  current: 'text-primary',
  upcoming: 'text-base-content/50',
};
