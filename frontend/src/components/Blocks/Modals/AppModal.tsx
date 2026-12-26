'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

import type { AppModalProps } from './types';
import { appModalSizeClasses } from './variants';

export function AppModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  actions,
  size = 'md',
  fullWidth = true,
  disableCloseButton = false,
  closeOnBackdropClick = true,
  closeOnEscape = true,
}: AppModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    onClose();
  };

  const handleBackdropClick = (
    event: React.MouseEvent<HTMLDialogElement>,
  ) => {
    if (
      closeOnBackdropClick &&
      event.target === dialogRef.current
    ) {
      onClose();
    }
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLDialogElement>,
  ) => {
    if (event.key === 'Escape' && !closeOnEscape) {
      event.preventDefault();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      onCancel={handleKeyDown}
      onClose={handleClose}
      aria-labelledby={title ? titleId : undefined}
      className="modal"
    >
      <div
        className={[
          'modal-box',
          fullWidth ? 'w-full' : 'w-auto',
          appModalSizeClasses[size],
          'bg-base-100',
          'border border-base-300',
          'p-0',
        ].join(' ')}
      >
        {(title || subtitle || !disableCloseButton) && (
          <div className="relative border-b border-base-300 bg-base-200 px-6 py-4">
            <div className="pr-8">
              {title && (
                <h3 id={titleId} className="text-lg font-semibold text-base-content">
                  {title}
                </h3>
              )}

              {subtitle && (
                <p className="mt-1 text-sm text-base-content/60">
                  {subtitle}
                </p>
              )}
            </div>

            {!disableCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="btn btn-sm btn-circle btn-ghost absolute right-4 top-4"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}

        <div className="bg-base-100 px-6 py-5">
          {children}
        </div>

        {actions && (
          <div className="flex items-center justify-end gap-2 border-t border-base-300 bg-base-100 px-6 py-4">
            {actions}
          </div>
        )}
      </div>
    </dialog>
  );
}