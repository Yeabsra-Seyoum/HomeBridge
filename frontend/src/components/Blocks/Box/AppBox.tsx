import type { AppBoxProps } from './types';
import {
  appBoxMarginClasses,
  appBoxPaddingClasses,
  appBoxRadiusClasses,
} from './variants';

export function AppBox({
  className = '',
  children,
  radius = 'lg',
  padding = 4,
  margin = 0,
  bordered = false,
  background = 'base',
  ...props
}: AppBoxProps) {
  const classes = [
    'w-full',
    appBoxPaddingClasses[padding],
    appBoxMarginClasses[margin],
    bordered ? 'border border-base-content/15' : '',
    appBoxRadiusClasses[radius],
    background === 'base' ? 'bg-base-100' : 'bg-transparent',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
}

