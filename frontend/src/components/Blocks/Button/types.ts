import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from 'react';

import type {
  AppButtonSize,
  AppButtonVariant,
} from './variant';

export type AppButtonBaseProps = {
  children: ReactNode;
  className?: string;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  block?: boolean;
  loading?: boolean;
};

export type AppButtonLinkProps = AppButtonBaseProps &
  Omit<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    'children' | 'className'
  > & {
    href: string;
    type?: never;
    loading?: never;
  };

export type AppButtonNativeProps = AppButtonBaseProps &
  Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'children' | 'className'
  > & {
    href?: never;
    type?: never;
    loading?: never;
  };

export type AppButtonProps =
  | AppButtonLinkProps
  | AppButtonNativeProps;