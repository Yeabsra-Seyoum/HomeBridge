import type { Metadata } from 'next';
import { getMyContracts } from '@/features/contracts/api/contracts';
import { getMyPayments } from '@/features/payments/api/payments';
import PaymentsHistory from '@/features/payments/components/PaymentsHistory';
import {
  summarizePayments,
  toPaymentRows,
} from '@/features/payments/utils/payment-view';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Company Payments | HomeBridge' };
// Payments received against the company's contracts; GET /payments is
// role-scoped on the backend, so the company sees its own rows only.
export default async function CompanyPaymentsPage() {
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
