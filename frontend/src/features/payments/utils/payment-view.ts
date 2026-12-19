import type { AppBadgeTone } from '@/components/Blocks/Badge';
import type { ContractSummary } from '@/features/contracts/types/contract';
import { contractReference } from '@/features/contracts/utils/contract-view';
import { depositFor } from '@/features/contracts/utils/deposit';

import type { Payment, PaymentStatus } from '../types/payment';
import { paymentMethodLabel } from './payment-methods';

// PAID means the buyer paid; VERIFIED means the company confirmed it got the
// money, which is when the deal is completed.
export const paymentStatusView: Record<
  PaymentStatus,
  { label: string; tone: AppBadgeTone }
> = {
  PENDING: { label: 'Processing', tone: 'amber' },
  PAID: { label: 'Paid', tone: 'green' },
  VERIFIED: { label: 'Completed', tone: 'blue' },
  FAILED: { label: 'Failed', tone: 'red' },
};

export type PaymentRow = Payment & {
  description: string;
  contractReference: string;
  imageUrl?: string;
  // Only the latest failed attempt of a contract that is still unpaid.
  canRetry: boolean;
};

export function toPaymentRows(
  payments: Payment[],
  contracts: ContractSummary[],
): PaymentRow[] {
  return payments.map((payment) => {
    const contract = contracts.find((item) => item.id === payment.contractId);
    const latest = contract?.latestPayment;

    return {
      ...payment,
      description: contract
        ? `Deposit · ${contract.listing.title}, ${contract.listing.address}`
        : 'Deposit',
      contractReference: contractReference(payment.contractId ?? ''),
      imageUrl: contract?.listing.imageUrl,
      canRetry:
        payment.status === 'FAILED' &&
        latest?.status === 'FAILED' &&
        latest.id === payment.id,
    };
  });
}

export type PaymentsSummary = {
  totalPaid: number;
  paidContracts: number;
  processing: number;
  processingCount: number;
  nextDue: {
    contractId: string;
    amount: number;
    description: string;
  } | null;
};

export function summarizePayments(
  payments: Payment[],
  contracts: ContractSummary[],
): PaymentsSummary {
  const paid = payments.filter(
    (item) => item.status === 'PAID' || item.status === 'VERIFIED',
  );
  const processing = payments.filter((item) => item.status === 'PENDING');

  // A signed contract whose deposit is not paid yet.
  const unpaid = contracts
    .filter(
      (contract) =>
        contract.state === 'SIGNED' &&
        (!contract.latestPayment || contract.latestPayment.status === 'FAILED'),
    )
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))[0];

  return {
    totalPaid: paid.reduce((sum, item) => sum + item.amount, 0),
    paidContracts: new Set(paid.map((item) => item.contractId)).size,
    processing: processing.reduce((sum, item) => sum + item.amount, 0),
    processingCount: processing.length,
    nextDue: unpaid
      ? {
          contractId: unpaid.id,
          amount: depositFor(unpaid.agreedPrice),
          description: `Deposit · ${unpaid.listing.title}, ${unpaid.listing.address}`,
        }
      : null,
  };
}

function csvCell(value: string | number) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function paymentsToCsv(rows: PaymentRow[]) {
  const header = [
    'Date',
    'Payment',
    'Contract',
    'Method',
    'Reference',
    'Amount',
    'Currency',
    'Status',
  ];
  const lines = rows.map((row) =>
    [
      row.createdAt.slice(0, 10),
      row.description,
      row.contractReference,
      paymentMethodLabel(row.method),
      row.reference ?? '',
      row.amount,
      row.currency,
      paymentStatusView[row.status].label,
    ]
      .map(csvCell)
      .join(','),
  );
  return [header.join(','), ...lines].join('\n');
}
