'use client';

import { Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';

import { AppButton } from '@/components/Blocks/Button';
import { AppModal } from '@/components/Blocks/Modals';
import { formatMoney } from '@/lib/format';

import { formatEthiopianPhone } from '../utils/payment-methods';

const WAIT_SECONDS = 120;

function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

// Shown while the payment waits for approval. It cannot be closed by
// clicking outside, so a second payment cannot start meanwhile.
export default function ApprovalModal({
  open,
  methodLabel,
  phoneNumber,
  amount,
  currency,
  onCancel,
}: {
  open: boolean;
  methodLabel: string;
  phoneNumber?: string;
  amount: number;
  currency: string;
  onCancel: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(WAIT_SECONDS);

  useEffect(() => {
    if (!open) return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setSecondsLeft(Math.max(0, WAIT_SECONDS - elapsed));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  const usesPhone = Boolean(phoneNumber);
  const timedOut = usesPhone && secondsLeft === 0;

  return (
    <AppModal
      open={open}
      onClose={onCancel}
      size="sm"
      disableCloseButton
      closeOnBackdropClick={false}
      closeOnEscape={false}
    >
      <div className="grid justify-items-center gap-3 py-2 text-center">
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary"
        >
          <Smartphone size={22} />
        </span>
        <h2 className="text-lg font-bold">
          {usesPhone ? 'Approve on your phone' : 'Processing your payment'}
        </h2>
        <p className="text-sm text-base-content/75" aria-live="polite">
          {timedOut
            ? `Still waiting? Check ${methodLabel} or try again.`
            : phoneNumber
              ? `We sent a ${methodLabel} request to ${formatEthiopianPhone(phoneNumber)}. Open ${methodLabel} and enter your PIN to pay ${formatMoney(amount, currency)}.`
              : `Paying ${formatMoney(amount, currency)} with ${methodLabel}. This takes a few seconds.`}
        </p>
        {!timedOut && (
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="loading loading-spinner loading-sm text-primary" />
            Waiting for approval
            {usesPhone && (
              <span className="text-base-content/60 tabular-nums">
                {formatCountdown(secondsLeft)}
              </span>
            )}
          </p>
        )}
        <AppButton variant="secondary" size="sm" onClick={onCancel}>
          {timedOut ? 'Try again' : 'Cancel payment'}
        </AppButton>
      </div>
    </AppModal>
  );
}
