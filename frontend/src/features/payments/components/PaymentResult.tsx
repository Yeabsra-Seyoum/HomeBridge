'use client';

import { Check, Clock, Printer, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { AppButton } from '@/components/Blocks/Button';
import { contractReference } from '@/features/contracts/utils/contract-view';
import { formatMoney } from '@/lib/format';

import type { Payment } from '../types/payment';
import { paymentMethodSummary } from '../utils/payment-methods';

const REFRESH_MS = 3000;

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Addis_Ababa',
  }).format(new Date(iso));
}

const looks = {
  success: {
    Icon: Check,
    circle: 'bg-success/15 text-success',
    title: 'Payment successful',
  },
  failed: {
    Icon: X,
    circle: 'bg-error/15 text-error',
    title: "Payment didn't go through",
  },
  pending: {
    Icon: Clock,
    circle: 'bg-warning/15 text-warning',
    title: 'Payment in progress',
  },
};

export default function PaymentResult({
  payment,
  propertyTitle,
}: {
  payment: Payment;
  propertyTitle: string;
}) {
  const router = useRouter();
  const kind =
    payment.status === 'FAILED'
      ? 'failed'
      : payment.status === 'PENDING'
        ? 'pending'
        : 'success';
  const { Icon, circle, title } = looks[kind];
  const amount = formatMoney(payment.amount, payment.currency);
  const contractHref = `/contracts/${payment.contractId}`;

  // A pending payment page checks again every few seconds.
  useEffect(() => {
    if (kind !== 'pending') return;
    const timer = window.setInterval(() => router.refresh(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [kind, router]);

  const details = [
    { label: 'Reference', value: payment.reference ?? '—' },
    { label: 'Method', value: paymentMethodSummary(payment) },
    {
      label: 'Contract',
      value: `${contractReference(payment.contractId ?? '')} · ${propertyTitle}`,
    },
    { label: 'Date', value: formatDateTime(payment.updatedAt) },
  ];

  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-lg pt-6 pb-20 max-[520px]:w-[calc(100%-20px)]">
      <section className="card border border-base-content/10 bg-base-100 px-6 py-8 max-[520px]:px-4">
        <div className="grid justify-items-center gap-2 text-center">
          <span
            aria-hidden="true"
            className={`grid size-14 place-items-center rounded-full ${circle}`}
          >
            <Icon size={28} strokeWidth={2.5} />
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
            {title}
          </h1>
          {kind === 'success' && (
            <>
              <p className="text-3xl font-extrabold tabular-nums">{amount}</p>
              <p className="text-sm text-base-content/65">
                Deposit paid for contract{' '}
                {contractReference(payment.contractId ?? '')}
              </p>
            </>
          )}
          {kind === 'failed' && (
            <p className="text-sm text-base-content/75">
              {payment.failureReason ?? 'The payment was declined'}. No money
              was taken.
            </p>
          )}
          {kind === 'pending' && (
            <p
              className="flex items-center gap-2 text-sm text-base-content/75"
              aria-live="polite"
            >
              <span className="loading loading-spinner loading-sm text-warning" />
              Waiting for {amount} to be approved. This page updates by itself.
            </p>
          )}
        </div>

        <dl className="mt-6 grid gap-2.5 border-t border-base-content/10 pt-5 text-sm">
          {kind !== 'success' && (
            <div className="flex justify-between gap-4">
              <dt className="text-base-content/60">Amount</dt>
              <dd className="text-right font-medium tabular-nums">{amount}</dd>
            </div>
          )}
          {details.map((item) => (
            <div key={item.label} className="flex justify-between gap-4">
              <dt className="shrink-0 text-base-content/60">{item.label}</dt>
              <dd className="min-w-0 text-right font-medium break-words">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        {kind === 'success' && (
          <div className="mt-5 rounded-xl bg-base-200 p-4 text-sm">
            <p className="font-semibold">What happens next</p>
            <p className="mt-1 text-base-content/70">
              The company checks that your deposit arrived. Once it confirms,
              the contract shows as completed.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-2 print:hidden">
          {kind === 'failed' ? (
            <>
              <AppButton
                href={`/payments/checkout?contractId=${payment.contractId}${payment.method ? `&method=${payment.method}` : ''}`}
                size="sm"
                className="rounded-lg"
              >
                Try again
              </AppButton>
              <AppButton
                href={`/payments/checkout?contractId=${payment.contractId}`}
                variant="secondary"
                size="sm"
                className="rounded-lg"
              >
                Choose another method
              </AppButton>
            </>
          ) : (
            <AppButton href={contractHref} size="sm" className="rounded-lg">
              Back to contract
            </AppButton>
          )}
          <AppButton
            href="/payments"
            variant="secondary"
            size="sm"
            className="rounded-lg"
          >
            View payments
          </AppButton>
          {kind === 'success' && (
            <AppButton
              variant="secondary"
              size="sm"
              className="gap-1.5 rounded-lg"
              onClick={() => window.print()}
            >
              <Printer aria-hidden="true" size={15} />
              Print receipt
            </AppButton>
          )}
        </div>
      </section>
    </div>
  );
}
