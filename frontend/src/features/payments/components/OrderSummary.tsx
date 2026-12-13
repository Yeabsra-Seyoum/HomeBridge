import { Lock, ShieldCheck } from 'lucide-react';

import { AppBadge } from '@/components/Blocks/Badge';
import { ContractThumb } from '@/features/contracts/components/ContractParts';
import type { ContractDetail } from '@/features/contracts/types/contract';
import { contractReference } from '@/features/contracts/utils/contract-view';
import { depositFor, DEPOSIT_RATE } from '@/features/contracts/utils/deposit';
import { formatMoney } from '@/lib/format';

export default function OrderSummary({
  contract,
  paying,
  onPay,
}: {
  contract: ContractDetail;
  paying: boolean;
  onPay: () => void;
}) {
  const deposit = depositFor(contract.agreedPrice);
  const currency = contract.currency;

  return (
    <div className="grid grid-cols-1 gap-4">
      <section
        aria-labelledby="order-summary-title"
        className="card border border-base-content/10 bg-base-100 p-5"
      >
        <h2 id="order-summary-title" className="font-semibold">
          Order summary
        </h2>

        <div className="mt-4 flex items-center gap-3">
          <ContractThumb imageUrl={contract.listing.imageUrl} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {contract.listing.title}, {contract.listing.address}
            </p>
            <p className="truncate text-xs text-base-content/60">
              Contract {contractReference(contract.id)} · {contract.agentName}
            </p>
            <AppBadge size="sm" tone="green" className="mt-1">
              Contract signed
            </AppBadge>
          </div>
        </div>

        <dl className="mt-4 grid gap-2 border-t border-base-content/10 pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-base-content/65">Agreed price</dt>
            <dd className="tabular-nums">
              {formatMoney(contract.agreedPrice, currency)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-base-content/65">
              Deposit ({Math.round(DEPOSIT_RATE * 100)}%)
            </dt>
            <dd className="tabular-nums">{formatMoney(deposit, currency)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-base-content/65">Service fee</dt>
            <dd className="tabular-nums">{formatMoney(0, currency)}</dd>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-base-content/10 pt-3">
            <dt className="font-semibold">Due today</dt>
            <dd className="text-2xl font-extrabold tabular-nums">
              {formatMoney(deposit, currency)}
            </dd>
          </div>
        </dl>

        {/* On phones the pay button sits in a bar at the bottom instead. */}
        <button
          type="button"
          onClick={onPay}
          disabled={paying}
          className="btn btn-primary mt-4 hidden h-12 gap-2 rounded-lg border-primary hover:border-brand-700 lg:flex"
        >
          <Lock aria-hidden="true" size={16} />
          Pay {formatMoney(deposit, currency)}
        </button>
        <p className="mt-3 text-center text-xs text-base-content/60">
          The balance of {formatMoney(contract.agreedPrice - deposit, currency)}{' '}
          is paid as agreed in the contract.
        </p>
      </section>

      <div className="flex gap-3 rounded-xl border border-success/30 bg-success/10 p-4 text-sm">
        <ShieldCheck
          aria-hidden="true"
          size={18}
          className="mt-0.5 shrink-0 text-success"
        />
        <p className="text-base-content/80">
          <strong className="text-base-content">
            You are paying a verified company.
          </strong>{' '}
          {contract.companyName ?? 'The seller'} was checked and approved by
          HomeBridge. Your receipt is saved under Payments.
        </p>
      </div>
    </div>
  );
}
