import type { AppBadgeTone } from '@/components/Blocks/Badge';
import type { StatusTimelineStep } from '@/components/Blocks/StatusTimeline';

import type { ContractSummary } from '../types/contract';

// action: the buyer has to do something. active: waiting on someone else.
// completed: signed and the deposit is confirmed by the company.
export type ContractGroup = 'action' | 'active' | 'completed';

export type ContractNextStep =
  | { label: string; href: string; primary: boolean }
  | { label: string; href?: undefined };

export type ContractView = {
  statusLabel: string;
  tone: AppBadgeTone;
  group: ContractGroup;
  nextStep: ContractNextStep;
  // Shown in the banner at the top of the list for contracts that need action.
  attention?: { title: string; description: string };
};

// "CTR-5521". The backend has no contract number, so it is made from the id.
export function contractReference(id: string) {
  return `CTR-${id.slice(0, 8).toUpperCase()}`;
}

// Works out the status, next step and group from the contract state, the
// buyer's signature and the latest payment. A payment button only appears
// once the contract is signed.
export function getContractView(contract: ContractSummary): ContractView {
  const contractHref = `/contracts/${contract.id}`;
  const checkoutHref = `/payments/checkout?contractId=${contract.id}`;
  const view = { label: 'View', href: contractHref, primary: false };
  const title = contract.listing.title;
  const home = `${title.charAt(0).toLowerCase()}${title.slice(1)} in ${contract.listing.address}`;

  if (contract.state === 'DRAFT') {
    return {
      statusLabel: 'Draft',
      tone: 'gray',
      group: 'active',
      nextStep: { label: 'Waiting for agent' },
    };
  }

  if (contract.state === 'AWAITING_SIGNATURES') {
    if (contract.buyerHasSigned) {
      return {
        statusLabel: 'Awaiting signatures',
        tone: 'amber',
        group: 'active',
        nextStep: { label: 'Waiting for agent' },
      };
    }
    return {
      statusLabel: 'Awaiting your signature',
      tone: 'amber',
      group: 'action',
      nextStep: { label: 'Sign now', href: contractHref, primary: true },
      attention: {
        title: `${contract.agentName} sent you a contract for the ${home}`,
        description: 'Review it and sign to move forward.',
      },
    };
  }

  switch (contract.latestPayment?.status) {
    case 'FAILED':
      return {
        statusLabel: 'Payment failed',
        tone: 'red',
        group: 'action',
        nextStep: { label: 'Retry payment', href: checkoutHref, primary: true },
        attention: {
          title: `The deposit for the ${home} did not go through`,
          description: 'You can try again with the same or another method.',
        },
      };
    case 'PENDING':
      return {
        statusLabel: 'Payment pending',
        tone: 'amber',
        group: 'active',
        nextStep: view,
      };
    case 'PAID':
      return {
        statusLabel: 'Deposit paid',
        tone: 'green',
        group: 'active',
        nextStep: view,
      };
    case 'VERIFIED':
      return {
        statusLabel: 'Completed',
        tone: 'blue',
        group: 'completed',
        nextStep: view,
      };
    default:
      return {
        statusLabel: 'Signed',
        tone: 'green',
        group: 'action',
        nextStep: { label: 'Pay deposit', href: checkoutHref, primary: true },
        attention: {
          title: `Your contract for the ${home} is signed`,
          description: 'Pay the deposit to continue.',
        },
      };
  }
}

export type ContractWithView = ContractSummary & { view: ContractView };

// Contracts that need the buyer's action come first, then the newest.
export function withViewsSorted(contracts: ContractSummary[]) {
  return contracts
    .map((contract) => ({ ...contract, view: getContractView(contract) }))
    .sort((a, b) => {
      const aAction = a.view.group === 'action' ? 0 : 1;
      const bAction = b.view.group === 'action' ? 0 : 1;
      if (aAction !== bAction) return aAction - bAction;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

// The progress bar on the contract page. current is the index of the step in
// progress; steps.length means every step is done.
export function getContractTimeline(contract: ContractSummary): {
  steps: StatusTimelineStep[];
  current: number;
  cancelled: boolean;
} {
  const payment = contract.latestPayment?.status;
  const buyerToSign =
    contract.state === 'AWAITING_SIGNATURES' && !contract.buyerHasSigned;
  const buyerToPay =
    contract.state === 'SIGNED' && (!payment || payment === 'FAILED');

  const steps: StatusTimelineStep[] = [
    { label: 'Draft' },
    { label: 'Signatures', subLabel: buyerToSign ? 'Your action' : undefined },
    { label: 'Signed' },
    {
      label: 'Deposit paid',
      subLabel: buyerToPay ? 'Your action' : undefined,
    },
    { label: 'Completed' },
  ];

  if (contract.state === 'DRAFT')
    return { steps, current: 0, cancelled: false };
  if (contract.state === 'AWAITING_SIGNATURES') {
    return { steps, current: 1, cancelled: false };
  }
  if (payment === 'VERIFIED') return { steps, current: 5, cancelled: false };
  if (payment === 'PAID') return { steps, current: 4, cancelled: false };
  return { steps, current: 3, cancelled: payment === 'FAILED' };
}
