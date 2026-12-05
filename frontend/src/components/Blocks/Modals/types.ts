import type { ReactNode } from 'react';

export type AppModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface AppModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  actions?: ReactNode;
  size?: AppModalSize;
  fullWidth?: boolean;
  disableCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
}