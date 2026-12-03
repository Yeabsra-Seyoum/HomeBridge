import { CircleAlert, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

// Server and account errors, shown above the form (never as a toast).
export function FormBanner({
  tone = 'error',
  title,
  children,
}: {
  tone?: 'error' | 'warning';
  title: ReactNode;
  children?: ReactNode;
}) {
  const Icon = tone === 'error' ? CircleAlert : TriangleAlert;
  return (
    <div
      role="alert"
      className={`flex gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${
        tone === 'error'
          ? 'border-error/25 bg-error/8 text-error'
          : 'border-warning/30 bg-warning/10 text-warning'
      }`}
    >
      <Icon size={18} className="mt-px shrink-0" aria-hidden />
      <div className="grid gap-0.5">
        <p className="font-semibold">{title}</p>
        {children && <div className="text-base-content/75">{children}</div>}
      </div>
    </div>
  );
}
