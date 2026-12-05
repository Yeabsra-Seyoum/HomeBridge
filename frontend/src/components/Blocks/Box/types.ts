import type { HTMLAttributes } from 'react';

export type AppBoxRadius =
  | 'none'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | 'full';

export interface AppBoxProps extends HTMLAttributes<HTMLDivElement> {
  radius?: AppBoxRadius;
  padding?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12;
  margin?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12;
  bordered?: boolean;
  background?: 'base' | 'transparent';
}