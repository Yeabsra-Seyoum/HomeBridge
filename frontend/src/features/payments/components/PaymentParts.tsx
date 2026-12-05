import { RotateCcw } from 'lucide-react';
import Link from 'next/link';

import { AppBadge } from '@/components/Blocks/Badge';
import { formatShortDate } from '@/lib/format';

import { paymentMethodLabel } from '../utils/payment-methods';
import { paymentStatusView, type PaymentRow } from '../utils/payment-view';

export function PaymentStatusBadge({ row }: { row: PaymentRow }) {
  const view = paymentStatusView[row.status];
  return (
    <AppBadge size="sm" tone={view.tone}>
      {view.label}
    </AppBadge>
  );
}

// "Deposit · Studio apartment, Sarbet" (a link to the receipt) and
// "5 Dec · Telebirr · HB-TX-4219-0708".
export function PaymentDescription({ row }: { row: PaymentRow }) {
  return (
    <span className="block min-w-0">
      <Link
        href={`/payments/${row.id}`}
        onClick={(event) => event.stopPropagation()}
        className="block truncate font-semibold text-base-content hover:text-primary focus-visible:text-primary"
      >
        {row.description}
      </Link>
      <span className="block truncate text-xs text-base-content/60">
        {formatShortDate(row.createdAt)} · {paymentMethodLabel(row.method)} ·{' '}
        {row.reference}
      </span>
    </span>
  );
}

export function RetryLink({ row }: { row: PaymentRow }) {
  if (!row.canRetry) return null;
  return (
    <Link
      href={`/payments/checkout?contractId=${row.contractId}&method=${row.method}`}
      onClick={(event) => event.stopPropagation()}
      aria-label={`Retry payment for ${row.description}`}
      className="btn btn-sm gap-1.5 rounded-lg border-base-300 bg-base-100 shadow-none hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
    >
      <RotateCcw aria-hidden="true" size={14} />
      Retry
    </Link>
  );
}
