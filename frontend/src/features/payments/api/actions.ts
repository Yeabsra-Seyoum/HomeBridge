'use server';
// Payment mutations: initializing a deposit through POST /payments/initialize
// and polling its state through GET /payments/:id (the backend exposes no
// cancel endpoint, so cancelling simply leaves the PENDING row behind).
import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';
import type { BackendPayment } from '@/types/backend';
import type { PaymentMethod, PaymentStatus } from '../types/payment';

async function token() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIES.access)?.value;
}

export async function startPayment(input: {
  contractId: string;
  amount: number;
  method?: PaymentMethod;
  phoneNumber?: string;
}): Promise<
  | { ok: true; paymentId: string }
  | { ok: false; message: string }
> {
  const result = await backendFetch<BackendPayment>('payments/initialize', {
    method: 'POST',
    token: await token(),
    body: {
      contractId: input.contractId,
      amount: input.amount,
      currency: 'ETB',
    },
  });
  if (result.ok) return { ok: true, paymentId: result.data.id };
  if (result.status === 0) return { ok: false, message: result.message };
  if (result.status === 409) {
    return {
      ok: false,
      message: 'This deposit already has a payment in progress.',
    };
  }
  return {
    ok: false,
    message: 'We could not start this payment. Try again shortly.',
  };
}

export async function checkPayment(
  paymentId: string,
): Promise<PaymentStatus | null> {
  const result = await backendFetch<BackendPayment>(`payments/${paymentId}`, {
    token: await token(),
  });
  return result.ok ? result.data.status : null;
}

export async function cancelPayment(_paymentId: string): Promise<void> {
  // No backend endpoint exists for cancelling an initialized payment; the
  // PENDING row either settles through the gateway webhook or fails.
}
