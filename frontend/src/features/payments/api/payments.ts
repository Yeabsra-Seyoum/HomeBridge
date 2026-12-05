import { findDemoContract } from '@/features/contracts/api/contracts';
import { depositFor } from '@/features/contracts/utils/deposit';

import type { Payment, PaymentMethod, PaymentStatus } from '../types/payment';

// The demo payment gateway. A payment starts as PENDING and settles a few
// seconds later, like a real gateway would after the buyer approves it on
// their phone. Phone numbers ending in 000 fail with "Insufficient balance",
// so the failure page can be tried too.
type DemoPayment = Payment & {
  settlesAt?: number;
  outcome?: { status: PaymentStatus; failureReason?: string };
};

const initialDemoPayments: DemoPayment[] = [
  {
    id: 'pay_5463',
    contractId: '5463',
    amount: 1240000,
    currency: 'ETB',
    status: 'FAILED',
    method: 'TELEBIRR',
    phoneNumber: '911000000',
    reference: 'HB-TX-5463-0212',
    failureReason: 'Insufficient balance',
    createdAt: '2026-12-02T11:05:00+03:00',
    updatedAt: '2026-12-02T11:05:00+03:00',
  },
  {
    id: 'pay_5410_a',
    contractId: '5410',
    amount: 435000,
    currency: 'ETB',
    status: 'FAILED',
    method: 'CBE_BIRR',
    phoneNumber: '933445566',
    reference: 'HB-TX-5410-1127',
    failureReason: 'The approval request timed out',
    createdAt: '2026-11-27T18:40:00+03:00',
    updatedAt: '2026-11-27T18:42:00+03:00',
  },
  {
    id: 'pay_5410',
    contractId: '5410',
    amount: 435000,
    currency: 'ETB',
    status: 'PAID',
    method: 'CARD',
    reference: 'HB-TX-5410-1128',
    createdAt: '2026-11-28T15:30:00+03:00',
    updatedAt: '2026-11-28T15:30:00+03:00',
  },
  {
    id: 'pay_5302',
    contractId: '5302',
    amount: 759000,
    currency: 'ETB',
    status: 'VERIFIED',
    method: 'CBE_BIRR',
    phoneNumber: '922334455',
    reference: 'HB-TX-5302-1118',
    createdAt: '2026-11-18T10:20:00+03:00',
    updatedAt: '2026-11-20T17:00:00+03:00',
  },
];

// Kept on globalThis so hot reloads in development do not reset it.
const demoStore = globalThis as typeof globalThis & {
  homebridgeDemoPayments?: DemoPayment[];
};
const demoPayments = (demoStore.homebridgeDemoPayments ??= initialDemoPayments);

function updateContractPayment(payment: DemoPayment) {
  const contract = findDemoContract(payment.contractId);
  if (!contract) return;
  contract.latestPayment = {
    id: payment.id,
    amount: payment.amount,
    status: payment.status,
  };
  contract.updatedAt = payment.updatedAt;
}

// Finishes a pending payment once its time has come.
function settle(payment: DemoPayment) {
  if (payment.status !== 'PENDING' || !payment.outcome || !payment.settlesAt) {
    return;
  }
  if (Date.now() < payment.settlesAt) return;

  payment.status = payment.outcome.status;
  payment.failureReason = payment.outcome.failureReason;
  payment.updatedAt = new Date().toISOString();
  updateContractPayment(payment);
}

// Lets the contract pages show a payment that finished in the meantime.
export function settleDemoPayments() {
  demoPayments.forEach(settle);
}

function publicCopy({ settlesAt, outcome, ...payment }: DemoPayment): Payment {
  void settlesAt;
  void outcome;
  return { ...payment };
}

// Replace with a fetch to `${process.env.NEXT_PUBLIC_API_URL}/payments/${id}`.
export async function getPayment(id: string): Promise<Payment | null> {
  const payment = demoPayments.find((item) => item.id === id);
  if (!payment) return null;
  settle(payment);
  return publicCopy(payment);
}

// Replace with a fetch to `${process.env.NEXT_PUBLIC_API_URL}/payments`.
export async function getMyPayments(): Promise<Payment[]> {
  settleDemoPayments();
  return demoPayments
    .map(publicCopy)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function randomDigits(length: number) {
  return Array.from({ length }, () => Math.floor(Math.random() * 10)).join('');
}

// Replace with POST /payments { contractId, amount, currency: "ETB", method }.
// Only a signed contract without a payment in progress or done can be paid.
export function createDemoPayment(input: {
  contractId: string;
  method: PaymentMethod;
  phoneNumber?: string;
}): Payment {
  const contract = findDemoContract(input.contractId);
  const current = contract?.latestPayment?.status;
  if (!contract || contract.state !== 'SIGNED') {
    throw new Error('This contract is not ready for payment.');
  }
  if (current && current !== 'FAILED') {
    throw new Error('This deposit is already paid or in progress.');
  }

  const now = new Date();
  const fails = input.phoneNumber?.endsWith('000') ?? false;
  const payment: DemoPayment = {
    id: `pay_${now.getTime().toString(36)}`,
    contractId: contract.id,
    amount: depositFor(contract.agreedPrice),
    currency: contract.currency,
    status: 'PENDING',
    method: input.method,
    phoneNumber: input.phoneNumber,
    reference: `HB-TX-${randomDigits(4)}-${randomDigits(4)}`,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    settlesAt: now.getTime() + (input.phoneNumber ? 6000 : 3000),
    outcome: fails
      ? { status: 'FAILED', failureReason: 'Insufficient balance' }
      : { status: 'PAID' },
  };

  demoPayments.push(payment);
  updateContractPayment(payment);
  return publicCopy(payment);
}

export function cancelDemoPayment(id: string) {
  const payment = demoPayments.find((item) => item.id === id);
  if (!payment || payment.status !== 'PENDING') return;
  payment.status = 'FAILED';
  payment.failureReason = 'You cancelled the payment';
  payment.outcome = undefined;
  payment.updatedAt = new Date().toISOString();
  updateContractPayment(payment);
}
