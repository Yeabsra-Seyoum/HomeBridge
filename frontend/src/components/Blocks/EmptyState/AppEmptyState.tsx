import type { ReactNode } from 'react';

export function AppEmptyState({
  title,
  description,
  icon,
  action,
  className = '',
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return <section role="status" className={`flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center ${className}`}>
    {icon && <div aria-hidden="true" className="mb-3 grid size-14 place-items-center rounded-full bg-primary/5 text-primary ring-8 ring-primary/[0.03]">{icon}</div>}
    <h2 className="text-sm font-bold text-base-content">{title}</h2>
    <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-base-content/60">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </section>;
}
