import type { SelectHTMLAttributes, ReactNode } from 'react';

import type {
  AppSelectSize,
  AppSelectVariant,
  AppSelectRadius,
} from './variant';

export type AppSelectOption = {
  label: string;
  value: string;
  disabled?: boolean;
};

export type AppSelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'size'
> & {
  size?: AppSelectSize;
  variant?: AppSelectVariant;
  radius?: AppSelectRadius;
  block?: boolean;
  error?: boolean;
  options?: AppSelectOption[];
  placeholder?: string;
  children?: ReactNode;
  label?: ReactNode;
  helperText?: ReactNode;
  errorMessage?: ReactNode;
  wrapperClassName?: string;
};