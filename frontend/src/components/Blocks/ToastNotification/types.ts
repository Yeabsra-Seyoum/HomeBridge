export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration: number;
}

export interface ToastContextType {
  showToast: (
    message: string,
    type?: ToastType,
    duration?: number
  ) => void;

  hideToast: () => void;
}

export interface ToastProviderProps {
  children: React.ReactNode;
}

export interface AppToastProps {
  toast: Toast;
  onClose: () => void;
}