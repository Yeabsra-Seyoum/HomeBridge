import { Info } from 'lucide-react';

import { AppButton } from '@/components/Blocks/Button';

// Shown on checkout when the contract cannot be paid right now.
export default function NothingToPay({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action: { label: string; href: string };
}) {
  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-xl pt-10 pb-20">
      <div className="card items-center gap-3 border border-base-content/10 bg-base-100 px-6 py-12 text-center">
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary"
        >
          <Info size={22} />
        </span>
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="max-w-sm text-sm text-base-content/70">{message}</p>
        <AppButton href={action.href} size="sm" className="mt-2 rounded-lg">
          {action.label}
        </AppButton>
      </div>
    </div>
  );
}
