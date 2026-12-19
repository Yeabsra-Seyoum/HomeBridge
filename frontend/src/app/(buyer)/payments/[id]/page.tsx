import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { getContract } from '@/features/contracts/api/contracts';
import { getPayment } from '@/features/payments/api/payments';
import PaymentResult from '@/features/payments/components/PaymentResult';

export const metadata: Metadata = { title: 'Payment | HomeBridge' };

type PaymentPageProps = { params: Promise<{ id: string }> };

export default async function PaymentPage({ params }: PaymentPageProps) {
  const { id } = await params;
  const payment = await getPayment(id);
  if (!payment) notFound();
  if (payment.status === 'PAID' || payment.status === 'VERIFIED') {
    redirect(`/payments/${id}/success`);
  }

  const contract = payment.contractId
    ? await getContract(payment.contractId)
    : null;
  return (
    <PaymentResult
      payment={payment}
      propertyTitle={contract?.listing.title ?? 'Property'}
    />
  );
}
