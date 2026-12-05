'use client';

import { X } from 'lucide-react';

import { toastVariants } from './variant';
import type { AppToastProps } from './types';

export function AppToast({ toast, onClose }: AppToastProps) {
  const variant = toastVariants[toast.type];
  const Icon = variant.icon;

  return (
    <div className="fixed right-5 top-5 z-[9999] w-full max-w-sm">
      <div
        key={toast.id}
        role={toast.type === 'error' ? 'alert' : 'status'}
        aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
        className={`alert ${variant.className} flex items-center gap-3 shadow-lg`}
      >
        <Icon size={22} />

        <p className="flex-1 text-sm font-medium">
          {toast.message}
        </p>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="btn btn-ghost btn-sm btn-circle"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}