import type { HTMLAttributes } from 'react';

import type {
  FlexDirection,
  FlexAlign,
  FlexJustify,
  FlexGap,
} from './variants';

export interface AppFlexBoxProps extends HTMLAttributes<HTMLDivElement> {
  direction?: FlexDirection;
  align?: FlexAlign;
  justify?: FlexJustify;
  gap?: FlexGap;
  wrap?: boolean;
  inline?: boolean;
  grow?: boolean;
  shrink?: boolean;
  basis?: 'auto' | 'full' | '1/2' | '1/3' | '2/3';
}