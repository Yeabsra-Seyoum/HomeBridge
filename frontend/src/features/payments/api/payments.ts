// Payment history backed by GET /payments (role-scoped on the backend: buyers
// see their own payments, companies theirs, agents those tied to their
// listings/contracts). Deposits are computed from the contract price, the
// same rule POST /payments/initialize is called with.
import type { BackendPaginated, BackendPayment } from '@/types/backend';
import { getServerToken, serverGetPage } from '@/lib/server/api';
import { depositFor } from '@/features/contracts/utils/deposit';
import type { ContractSummary } from '@/features/contracts/types/contract';
import type { Payment } from '../types/payment';

function toPayment(payment: BackendPayment): Payment {
  return {
    id: payment.id,
    contractId: payment.contractId,
    listingId: payment.listingId,
    amount: Number(payment.amount),
    currency: payment.currency ?? 'ETB',
    status: payment.status,
    // The backend gateway does not expose a method/phone/reference yet.
    reference: undefined,
    failureReason:
      payment.status === 'FAILED' ? 'The payment did not go through' : undefined,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

export async function getMyPayments(): Promise<Payment[]> {
  const token = await getServerToken();
  if (!token) return [];
  const page = await serverGetPage<BackendPayment>(
    'payments',
    { page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'DESC' },
    token,
  );
  return page.items
    .map(toPayment)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// Kept for callers that still resolve a single payment by id (the pending
// checkout page). Uses the same role-scoped list endpoint.
export async function getPayment(id: string): Promise<Payment | null> {
  const payments = await getMyPayments();
  return payments.find((payment) => payment.id === id) ?? null;
}

/** The deposit amount the buyer owes for a signed contract. */
export function depositForContract(contract: ContractSummary): number {
  return depositFor(contract.agreedPrice);
}
