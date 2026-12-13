export type AppButtonVariant = 'primary' | 'secondary';

export type AppButtonSize = 'sm' | 'md' | 'lg';

export const appButtonVariantClasses: Record<
  AppButtonVariant,
  string
> = {
  primary:
    'btn-primary border-primary text-primary-content hover:border-brand-700',
  secondary:
    'border-base-300 bg-base-100 text-base-content hover:border-primary/50 hover:bg-primary/10 hover:text-primary',
};

export const appButtonSizeClasses: Record<
  AppButtonSize,
  string
> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg',
};