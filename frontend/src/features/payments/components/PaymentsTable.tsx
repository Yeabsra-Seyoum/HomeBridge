'use client';

import { useRouter } from 'next/navigation';

import {
  AppTable,
  type AppTableColumn,
  type AppTablePagination,
} from '@/components/Blocks/AppTable';
import { formatMoney } from '@/lib/format';

import type { PaymentRow } from '../utils/payment-view';
import {
  PaymentDescription,
  PaymentStatusBadge,
  RetryLink,
} from './PaymentParts';

const columns: AppTableColumn<PaymentRow>[] = [
  {
    key: 'description',
    title: 'Payment',
    className: 'min-w-72 max-w-0 w-full',
    render: (row) => <PaymentDescription row={row} />,
  },
  {
    key: 'amount',
    title: 'Amount',
    className: 'text-right',
    render: (row) => (
      <span className="font-semibold whitespace-nowrap tabular-nums">
        {formatMoney(row.amount, row.currency)}
      </span>
    ),
  },
  {
    key: 'status',
    title: 'Status',
    render: (row) => <PaymentStatusBadge row={row} />,
  },
  {
    key: 'retry',
    title: 'Action',
    className: 'text-right w-28',
    render: (row) => <RetryLink row={row} />,
  },
];

export default function PaymentsTable({
  rows,
  pagination,
}: {
  rows: PaymentRow[];
  pagination: AppTablePagination;
}) {
  const router = useRouter();

  return (
    <AppTable
      columns={columns}
      data={rows}
      rowKey="id"
      ariaLabel="Your payments"
      emptyMessage="No payments here"
      emptyDescription="Try another filter or a longer date range."
      onRowClick={(row) => router.push(`/payments/${row.id}`)}
      pagination={pagination}
      showPagination={pagination.total > 0}
    />
  );
}
