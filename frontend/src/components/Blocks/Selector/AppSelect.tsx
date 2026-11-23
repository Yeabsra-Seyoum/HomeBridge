import type { ReactNode } from 'react';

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
    'focus:border-primary',
    'focus:ring-0',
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
    ...selectProps
  } = props;

  const classes = getSelectClasses({
    size,
    variant,
    radius,
    block,
    error,
    className,
  });

  return (
    <select
      className={classes}
      aria-invalid={error || undefined}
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
}