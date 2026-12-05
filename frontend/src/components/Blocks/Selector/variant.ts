export type AppSelectSize = 'sm' | 'md' | 'lg';

export type AppSelectVariant = 'bordered' | 'ghost';

export type AppSelectRadius =
  | 'none'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | 'full';

export const appSelectSizeClasses: Record<AppSelectSize, string> = {
  sm: 'select-sm',
  md: '',
  lg: 'select-lg',
};

export const appSelectVariantClasses: Record<AppSelectVariant, string> = {
  bordered: 'select-bordered',
  ghost: 'select-ghost',
};

export const appSelectRadiusClasses: Record<AppSelectRadius, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
};