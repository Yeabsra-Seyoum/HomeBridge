import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  type LucideIcon,
} from 'lucide-react';

import type { ToastType } from './types';

interface ToastVariant {
  className: string;
  icon: LucideIcon;
}

export const toastVariants: Record<ToastType, ToastVariant> = {
  success: {
    className: 'alert-success',
    icon: CheckCircle2,
  },

  error: {
    className: 'alert-error',
    icon: AlertCircle,
  },

  warning: {
    className: 'alert-warning',
    icon: AlertTriangle,
  },

  info: {
    className: 'alert-info',
    icon: Info,
  },
};