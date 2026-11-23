import { useId, type ReactNode } from 'react';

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
      ? 'border-error focus:border-error focus:ring-1 focus:ring-error/20'
      : 'focus:border-primary focus:ring-1 focus:ring-primary/20',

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
    label,
    helperText,
    errorMessage,
    wrapperClassName,
    id,
    ...inputProps
  } = props;
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const message = error && errorMessage ? errorMessage : helperText;

  const classes = getInputClasses({
    size,
    variant,
    radius,
    block,
    error,
    className,
  });

  const input = (
    <input
      id={inputId}
      className={classes}
      aria-invalid={error || undefined}
      aria-describedby={
        message ? `${inputId}-message` : inputProps['aria-describedby']
      }
      {...inputProps}
    />
  );

  if (!label && !message) return input;

  return (
    <div className={`grid gap-1.5 ${wrapperClassName ?? ''}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-base-content"
        >
          {label}
        </label>
      )}
      {input}
      {message && (
        <p
          id={`${inputId}-message`}
          className={
            error
              ? 'text-xs text-error'
              : 'text-xs text-base-content/60'
          }
        >
          {message}
        </p>
      )}
    </div>
  );
}