'use client';

import { AppButton } from '@/components/Blocks/Button';
import { Icon } from '@/components/ui/Icon';

export function AdminAlertBanner({
  title = 'Something went wrong',
  message,
  onRetry,
  className = '',
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border border-error/30 bg-error/8 px-4 py-3.5 text-sm ${className}`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon
          name="alert-triangle"
          size={17}
          className="mt-0.5 shrink-0 text-error"
        />
        <div className="min-w-0">
          <p className="font-semibold text-error">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-error/90">
            {message}
          </p>
        </div>
      </div>

      {onRetry && (
        <AppButton variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </AppButton>
      )}
    </div>
  );
}
