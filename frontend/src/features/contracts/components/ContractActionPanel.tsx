'use client';

import { CircleCheck, Clock, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';

import { AppButton } from '@/components/Blocks/Button';
import { formatMoney, formatShortDate } from '@/lib/format';

import type { ContractDetail } from '../types/contract';
import { depositFor } from '../utils/deposit';
import SignBox from './SignBox';

function Panel({
  icon,
  title,
  children,
  highlight = false,
  focusOnMount = false,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  highlight?: boolean;
  focusOnMount?: boolean;
}) {
  return (
    <section
      className={`card gap-3 bg-base-100 p-5 ${
        highlight
          ? 'border-2 border-primary/60'
          : 'border border-base-content/10'
      }`}
    >
      <h2
        // After signing, move focus here so screen readers hear what changed.
        ref={(element) => {
          if (focusOnMount) element?.focus();
        }}
        tabIndex={-1}
        className="flex items-center gap-2 font-semibold outline-none"
      >
        <span aria-hidden="true" className="text-primary">
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

// What the buyer can do next: sign, pay the deposit, or wait.
export default function ContractActionPanel({
  contract,
  justSigned,
  onSigned,
}: {
  contract: ContractDetail;
  justSigned: boolean;
  onSigned: (signedAt: string) => void;
}) {
  const buyerSignature = contract.signatures.find((s) => s.role === 'BUYER');
  const payment = contract.latestPayment?.status;
  const deposit = depositFor(contract.agreedPrice);
  const checkoutHref = `/payments/checkout?contractId=${contract.id}`;

  if (contract.state === 'DRAFT') {
    return (
      <Panel icon={<Clock size={18} />} title="Not ready to sign yet">
        <p className="text-sm text-base-content/70">
          {contract.agentName} is still preparing this contract. You can sign it
          once it is sent to you.
        </p>
      </Panel>
    );
  }

  if (contract.state === 'AWAITING_SIGNATURES') {
    if (!contract.buyerHasSigned) {
      return <SignBox contract={contract} onSigned={onSigned} />;
    }
    return (
      <Panel
        icon={<Clock size={18} />}
        title="Waiting for the agent"
        focusOnMount={justSigned}
      >
        <p className="text-sm text-base-content/70">
          You signed
          {buyerSignature?.signedAt
            ? ` on ${formatShortDate(buyerSignature.signedAt)}`
            : ''}
          . {contract.agentName} still needs to sign. You can pay the deposit
          after that.
        </p>
      </Panel>
    );
  }

  if (!payment || payment === 'FAILED') {
    return (
      <Panel
        icon={<Wallet size={18} />}
        title={
          payment === 'FAILED'
            ? 'Your last payment did not go through'
            : 'Both sides have signed'
        }
        highlight
        focusOnMount={justSigned}
      >
        <p className="text-sm text-base-content/70">
          Pay the deposit to continue.
        </p>
        <p className="text-2xl font-extrabold tabular-nums">
          {formatMoney(deposit, contract.currency)}
        </p>
        <AppButton href={checkoutHref} block className="rounded-lg">
          {payment === 'FAILED' ? 'Try the payment again' : 'Pay deposit'}
        </AppButton>
      </Panel>
    );
  }

  if (payment === 'PENDING') {
    return (
      <Panel icon={<Clock size={18} />} title="Payment in progress">
        <p className="text-sm text-base-content/70">
          Your deposit payment is being processed. This page updates when it is
          done.
        </p>
      </Panel>
    );
  }

  if (payment === 'PAID') {
    return (
      <Panel icon={<CircleCheck size={18} />} title="Deposit paid">
        <p className="text-sm text-base-content/70">
          {contract.companyName ?? 'The company'} will confirm that it received
          your deposit.
        </p>
      </Panel>
    );
  }

  return (
    <Panel icon={<CircleCheck size={18} />} title="Completed">
      <p className="text-sm text-base-content/70">
        {contract.companyName ?? 'The company'} confirmed your deposit. The rest
        follows the terms of the contract.
      </p>
    </Panel>
  );
}
