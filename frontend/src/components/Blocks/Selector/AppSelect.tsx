import { useId, type ReactNode } from 'react';

import type { AppSelectProps } from './types';

import {
  appSelectSizeClasses,
  appSelectVariantClasses,
  appSelectRadiusClasses,
} from './variant';

export type { AppSelectProps, AppSelectOption } from './types';

export type {
  AppSelectSize,
  AppSelectVariant,
  AppSelectRadius,
} from './variant';

function getSelectClasses({
  size = 'md',
  variant = 'bordered',
  radius = 'lg',
  block = false,
  error = false,
  className,
}: AppSelectProps): string {
  return [
    'select',
    appSelectSizeClasses[size],
    appSelectVariantClasses[variant],
    appSelectRadiusClasses[radius],

    // Focus styles
    'focus:outline-none',
    error ? 'border-error focus:border-error focus:ring-1 focus:ring-error/20'
      : 'focus:border-primary focus:ring-1 focus:ring-primary/20',
    'focus:shadow-none',

    // Other styles
    block ? 'w-full' : '',
    error ? 'select-error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export function AppSelect(props: AppSelectProps): ReactNode {
  const {
    size,
    variant,
    radius,
    block,
    error,
    className,
    options,
    placeholder,
    children,
    label,
    helperText,
    errorMessage,
    wrapperClassName,
    id,
    ...selectProps
  } = props;
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const message = error && errorMessage ? errorMessage : helperText;

  const classes = getSelectClasses({
    size,
    variant,
    radius,
    block,
    error,
    className,
  });

  const select = (
    <select
      id={selectId}
      className={classes}
      aria-invalid={error || undefined}
      aria-describedby={
        message ? `${selectId}-message` : selectProps['aria-describedby']
      }
      {...selectProps}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}

      {children ??
        options?.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
    </select>
  );

  if (!label && !message) return select;

  return (
    <div className={`grid gap-1.5 ${wrapperClassName ?? ''}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-base-content"
        >
          {label}
        </label>
      )}
      {select}
      {message && (
        <p
          id={`${selectId}-message`}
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