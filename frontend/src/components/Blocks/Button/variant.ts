export type AppButtonVariant = 'primary' | 'secondary';

export type AppButtonSize = 'sm' | 'md' | 'lg';

export const appButtonVariantClasses: Record<
  AppButtonVariant,
  string
> = {
  primary: 'btn-primary',
  secondary:
    'border border-gray-300 bg-white text-black hover:border-black hover:bg-white hover:text-black',
};

export const appButtonSizeClasses: Record<
  AppButtonSize,
  string
> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg',
};