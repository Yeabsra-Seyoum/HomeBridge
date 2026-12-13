export type AppInputSize = 'sm' | 'md' | 'lg';

export type AppInputVariant = 'bordered' | 'ghost';

export type AppInputRadius =
  | 'none'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | 'full';

export const appInputSizeClasses: Record<AppInputSize, string> = {
  sm: 'input-sm',
  md: '',
  lg: 'input-lg',
};

export const appInputVariantClasses: Record<AppInputVariant, string> = {
  bordered: 'input-bordered',
  ghost: 'input-ghost',
};

export const appInputRadiusClasses: Record<AppInputRadius, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
};