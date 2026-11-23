import type { ReactNode } from 'react';

import type { AppInputProps } from './types';

import {
  appInputSizeClasses,
  appInputVariantClasses,
  appInputRadiusClasses,
} from './variant';

export type { AppInputProps } from './types';

export type {
  AppInputSize,
  AppInputVariant,
  AppInputRadius,
} from './variant';

function getInputClasses({
  size = 'md',
  variant = 'bordered',
  radius = 'lg',
  block = false,
  error = false,
  className,
}: AppInputProps): string {
  return [
    'input',
    appInputSizeClasses[size],
    appInputVariantClasses[variant],
    appInputRadiusClasses[radius],
    'focus:outline-none',
    error
      ? 'focus:border-error focus:ring-0.75 focus:ring-error/20'
      : 'focus:border-primary focus:ring-0.75 focus:ring-primary/20',

    // Other styles
    block ? 'w-full' : '',
    error ? 'input-error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export function AppInput(props: AppInputProps): ReactNode {
  const {
    size,
    variant,
    radius,
    block,
    error,
    className,
    ...inputProps
  } = props;

  const classes = getInputClasses({
    size,
    variant,
    radius,
    block,
    error,
    className,
  });

  return (
    <input
      className={classes}
      aria-invalid={error || undefined}
      {...inputProps}
    />
  );
}