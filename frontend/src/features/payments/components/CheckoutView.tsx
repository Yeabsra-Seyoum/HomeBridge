'use client';

import { ArrowLeft, Lock } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useToast } from '@/components/Blocks/ToastNotification';
import type { ContractDetail } from '@/features/contracts/types/contract';
import { contractReference } from '@/features/contracts/utils/contract-view';
import { depositFor } from '@/features/contracts/utils/deposit';
import { formatMoney } from '@/lib/format';

import { cancelPayment, checkPayment, startPayment } from '../api/actions';
import type { PaymentMethod } from '../types/payment';
import {
  normalizeEthiopianPhone,
  paymentMethodLabel,
  paymentMethods,
} from '../utils/payment-methods';
import ApprovalModal from './ApprovalModal';
import MethodPicker from './MethodPicker';
import OrderSummary from './OrderSummary';

const POLL_MS = 3000;

export default function CheckoutView({
  contract,
  initialMethod = 'TELEBIRR',
}: {
  contract: ContractDetail;
  initialMethod?: PaymentMethod;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string>();
  const [starting, setStarting] = useState(false);
  const [pending, setPending] = useState<{
    id: string;
    phoneNumber?: string;
  } | null>(null);

  const deposit = depositFor(contract.agreedPrice);
  const usesPhone =
    paymentMethods.find((item) => item.value === method)?.usesPhone ?? false;

  // Ask the server every few seconds whether the payment went through, then
  // open the receipt or the failure page.
  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(async () => {
      const status = await checkPayment(pending.id);
      if (!status || status === 'PENDING') return;
      window.clearInterval(timer);
      router.push(
        status === 'FAILED'
          ? `/payments/${pending.id}`
          : `/payments/${pending.id}/success`,
      );
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [pending, router]);

  async function handlePay() {
    let phoneNumber: string | undefined;
    if (usesPhone) {
      const normalized = normalizeEthiopianPhone(phone);
      if (!normalized) {
        setPhoneError('Enter a 9-digit mobile number, like 91 234 5678.');
        return;
      }
      phoneNumber = normalized;
    }

    setStarting(true);
    try {
      const result = await startPayment({
        contractId: contract.id,
        amount: deposit,
        method,
        phoneNumber,
      });
      if (!result.ok) {
        showToast(result.message, 'error');
        return;
      }
      setPending({ id: result.paymentId, phoneNumber });
    } catch {
      showToast('The payment could not start. Please try again.', 'error');
    } finally {
      setStarting(false);
    }
  }

  async function handleCancel() {
    if (!pending) return;
    await cancelPayment(pending.id);
    setPending(null);
    showToast(
      'Payment cancelled on this screen. The request may still settle.',
      'info',
    );
    router.refresh();
  }

  const busy = starting || pending !== null;

  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1100px] pt-2 pb-28 max-[520px]:w-[calc(100%-20px)] lg:pb-16">
      <Link
        href={`/contracts/${contract.id}`}
        className="inline-flex items-center gap-1.5 text-sm text-base-content/65 hover:text-primary"
      >
        <ArrowLeft aria-hidden="true" size={15} />
        Back to contract
      </Link>

      <h1 className="mt-3 text-[clamp(24px,3vw,32px)] font-extrabold tracking-tight">
        Choose how to pay
      </h1>
      <p className="mt-1 text-sm text-base-content/65">
        Deposit for contract {contractReference(contract.id)}
      </p>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <MethodPicker
          value={method}
          onChange={(next) => {
            setMethod(next);
            setPhoneError(undefined);
          }}
          phone={phone}
          phoneError={phoneError}
          onPhoneChange={(value) => {
            setPhone(value);
            setPhoneError(undefined);
          }}
        />
        <OrderSummary contract={contract} paying={busy} onPay={handlePay} />
      </div>

      {/* Phones: the total and the pay button stay at the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-base-content/10 bg-base-100 px-4 py-3 lg:hidden">
        <div>
          <p className="text-xs text-base-content/60">Total today</p>
          <p className="font-extrabold tabular-nums">
            {formatMoney(deposit, contract.currency)}
          </p>
        </div>
        <button
          type="button"
          onClick={handlePay}
          disabled={busy}
          className="btn btn-primary gap-2 rounded-lg border-primary px-6"
        >
          <Lock aria-hidden="true" size={16} />
          Pay now
        </button>
      </div>

      {pending && (
        <ApprovalModal
          open
          methodLabel={paymentMethodLabel(method)}
          phoneNumber={pending.phoneNumber}
          amount={deposit}
          currency={contract.currency}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
