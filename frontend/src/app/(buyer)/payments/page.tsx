import type { Metadata } from 'next';

import { getMyContracts } from '@/features/contracts/api/contracts';
import { getMyPayments } from '@/features/payments/api/payments';
import PaymentsHistory from '@/features/payments/components/PaymentsHistory';
import {
  summarizePayments,
  toPaymentRows,
} from '@/features/payments/utils/payment-view';

export const metadata: Metadata = { title: 'Payments | HomeBridge' };

// The demo payments change while the server runs, so render on every visit.
export const dynamic = 'force-dynamic';

export default async function PaymentsPage() {
  const [payments, contracts] = await Promise.all([
    getMyPayments(),
    getMyContracts(),
  ]);

  return (
    <PaymentsHistory
      rows={toPaymentRows(payments, contracts)}
      summary={summarizePayments(payments, contracts)}
    />
  );
}
