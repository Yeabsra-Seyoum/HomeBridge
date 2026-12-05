import type { HTMLAttributes, ReactNode } from 'react';

import type { AppBadgeSize, AppBadgeTone } from './variant';

export type AppBadgeProps = Omit<
  HTMLAttributes<HTMLSpanElement>,
  'children'
> & {
  children: ReactNode;
  tone?: AppBadgeTone;
  size?: AppBadgeSize;
  // Shown before the text, for example <Icon name="check" size={12} />.
  icon?: ReactNode;
};
