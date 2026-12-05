'use client';

import { useRouter } from 'next/navigation';

import { AppBadge } from '@/components/Blocks/Badge';
import { AppTable, type AppTableColumn } from '@/components/Blocks/AppTable';
import { formatMoney, formatShortDate } from '@/lib/format';

import type { ContractWithView } from '../utils/contract-view';
import { ContractNextStep, ContractProperty } from './ContractParts';

const contractTypeLabel = {
  PURCHASE: 'Purchase',
  RESERVATION: 'Reservation',
} as const;

const columns: AppTableColumn<ContractWithView>[] = [
  {
    key: 'listing',
    title: 'Property',
    className: 'min-w-64',
    render: (contract) => <ContractProperty contract={contract} />,
  },
  {
    key: 'agentName',
    title: 'Agent',
    render: (contract) => (
      <span className="block">
        <span className="block whitespace-nowrap">{contract.agentName}</span>
        {contract.companyName && (
          <span className="block text-xs whitespace-nowrap text-base-content/60">
            {contract.companyName}
          </span>
        )}
      </span>
    ),
  },
  {
    key: 'agreedPrice',
    title: 'Amount',
    render: (contract) => (
      <span className="block">
        <span className="block font-semibold whitespace-nowrap tabular-nums">
          {formatMoney(contract.agreedPrice, contract.currency)}
        </span>
        <span className="block text-xs text-base-content/60">
          {contractTypeLabel[contract.type]}
        </span>
      </span>
    ),
  },
  {
    key: 'state',
    title: 'Status',
    render: (contract) => (
      <AppBadge size="sm" tone={contract.view.tone}>
        {contract.view.statusLabel}
      </AppBadge>
    ),
  },
  {
    key: 'updatedAt',
    title: 'Updated',
    render: (contract) => (
      <span className="whitespace-nowrap text-base-content/70">
        {formatShortDate(contract.updatedAt)}
      </span>
    ),
  },
  {
    key: 'nextStep',
    title: 'Next step',
    className: 'text-right',
    render: (contract) => <ContractNextStep contract={contract} />,
  },
];

export default function ContractsTable({
  contracts,
}: {
  contracts: ContractWithView[];
}) {
  const router = useRouter();

  return (
    <AppTable
      columns={columns}
      data={contracts}
      rowKey="id"
      ariaLabel="Your contracts"
      emptyMessage="No contracts here"
      emptyDescription="Try another filter or a different search."
      onRowClick={(contract) => router.push(`/contracts/${contract.id}`)}
    />
  );
}
