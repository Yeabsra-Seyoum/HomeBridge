'use server';

import type { PaymentMethod, PaymentStatus } from '../types/payment';
import { cancelDemoPayment, createDemoPayment, getPayment } from './payments';

export async function startPayment(input: {
  contractId: string;
  method: PaymentMethod;
  phoneNumber?: string;
}): Promise<{ paymentId: string }> {
  const payment = createDemoPayment(input);
  return { paymentId: payment.id };
}

export async function checkPayment(
  paymentId: string,
): Promise<PaymentStatus | null> {
  const payment = await getPayment(paymentId);
  return payment?.status ?? null;
}

export async function cancelPayment(paymentId: string): Promise<void> {
  cancelDemoPayment(paymentId);
}
