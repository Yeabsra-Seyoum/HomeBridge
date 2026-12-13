import type { AppFlexBoxProps } from './types';

import {
  flexDirectionClasses,
  flexAlignClasses,
  flexJustifyClasses,
  flexGapClasses,
  flexBasisClasses,
} from './variants';

export function AppFlexBox({
  children,
  className = '',
  direction = 'row',
  align = 'center',
  justify = 'start',
  gap = 0,
  wrap = false,
  inline = false,
  grow,
  shrink,
  basis,
  ...props
}: AppFlexBoxProps) {
  const classes = [
    inline ? 'inline-flex' : 'flex',
    flexDirectionClasses[direction],
    flexAlignClasses[align],
    flexJustifyClasses[justify],
    flexGapClasses[gap],
    wrap ? 'flex-wrap' : '',
    grow ? 'flex-grow' : '',
    shrink === false ? 'flex-shrink-0' : '',
    basis ? flexBasisClasses[basis] : '',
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