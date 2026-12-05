import Link from 'next/link';
import type { ReactNode } from 'react';

import type {
  AppButtonLinkProps,
  AppButtonNativeProps,
  AppButtonProps,
} from './types';

import {
  appButtonSizeClasses,
  appButtonVariantClasses,
  type AppButtonSize,
  type AppButtonVariant,
} from './variant';

export type {
  AppButtonLinkProps,
  AppButtonNativeProps,
  AppButtonProps,
} from './types';

export type {
  AppButtonSize,
  AppButtonVariant,
} from './variant';

// Generate common button classes
function getButtonClasses(
  variant: AppButtonVariant,
  size: AppButtonSize,
  block: boolean,
  className?: string,
): string {
  return [
    'btn',
    appButtonVariantClasses[variant],
    appButtonSizeClasses[size],
    block ? 'btn-block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

// Link component
function AppButtonLink(props: AppButtonLinkProps) {
  const {
    href,
    variant = 'primary',
    size = 'md',
    block = false,
    className,
    children,
    ...linkProps
  } = props;

  const classes = getButtonClasses(
    variant,
    size,
    block,
    className,
  );

  return (
    <Link
      href={href}
      className={classes}
      {...linkProps}
    >
      {children}
    </Link>
  );
}

// Native button component
function AppButtonNative(props: AppButtonNativeProps) {
  const {
    variant = 'primary',
    size = 'md',
    block = false,
    className,
    children,
    type = 'button',
    loading = false,
    disabled,
    ...buttonProps
  } = props;

  const classes = getButtonClasses(
    variant,
    size,
    block,
    className,
  );

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading}
      {...buttonProps}
    >
      {loading && (
        <span className="loading loading-spinner loading-sm" />
      )}

      {children}
    </button>
  );
}

// Main component with overloads
export function AppButton(props: AppButtonLinkProps): ReactNode;
export function AppButton(props: AppButtonNativeProps): ReactNode;

export function AppButton(props: AppButtonProps) {
  if ('href' in props && props.href !== undefined) {
    return <AppButtonLink {...props} />;
  }

  return <AppButtonNative {...props} />;
}