import type { ReactNode } from 'react';

import type { AppBadgeProps } from './types';

import { appBadgeSizeClasses, appBadgeToneClasses } from './variant';

export type { AppBadgeProps } from './types';

export type { AppBadgeSize, AppBadgeTone } from './variant';

export function AppBadge(props: AppBadgeProps): ReactNode {
  const {
    tone = 'gray',
    size = 'md',
    icon,
    className,
    children,
    ...spanProps
  } = props;

  const classes = [
    'badge rounded-md border-0 font-semibold whitespace-nowrap',
    appBadgeToneClasses[tone],
    appBadgeSizeClasses[size],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} {...spanProps}>
      {icon && (
        <span aria-hidden="true" className="inline-flex shrink-0">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}
