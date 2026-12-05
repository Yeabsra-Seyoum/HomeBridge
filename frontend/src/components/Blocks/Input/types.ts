import type { InputHTMLAttributes, ReactNode } from 'react';

import type {
  AppInputSize,
  AppInputVariant,
  AppInputRadius,
} from './variant';

export type AppInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size'
> & {
  size?: AppInputSize;
  variant?: AppInputVariant;
  radius?: AppInputRadius;
  block?: boolean;
  error?: boolean;
  label?: ReactNode;
  helperText?: ReactNode;
  errorMessage?: ReactNode;
  wrapperClassName?: string;
};