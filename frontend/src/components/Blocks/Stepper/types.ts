export type StepperProps = {
  steps: string[];
  // Shorter labels for small screens, e.g. "Prefs" for "Preferences".
  shortSteps?: string[];
  // Index of the current step, from 0.
  current: number;
  className?: string;
};

export type StepState = 'done' | 'current' | 'upcoming';
