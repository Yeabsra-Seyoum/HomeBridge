import { AppBadge } from '@/components/Blocks/Badge';
import { formatMoney, formatShortDate } from '@/lib/format';

import type { ContractWithView } from '../utils/contract-view';
import { ContractNextStep, ContractProperty } from './ContractParts';

// The phone version of one table row.
export default function ContractCard({
  contract,
}: {
  contract: ContractWithView;
}) {
  return (
    <article className="card min-w-0 gap-4 border border-base-content/10 bg-base-100 p-4">
      <div className="grid min-w-0 gap-3">
        <ContractProperty contract={contract} />
        <AppBadge
          size="sm"
          tone={contract.view.tone}
          className="justify-self-start"
        >
          {contract.view.statusLabel}
        </AppBadge>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-base-content/60">Amount</dt>
          <dd className="font-semibold tabular-nums">
            {formatMoney(contract.agreedPrice, contract.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-base-content/60">Agent</dt>
          <dd className="truncate">{contract.agentName}</dd>
        </div>
        <div>
          <dt className="text-xs text-base-content/60">Updated</dt>
          <dd>{formatShortDate(contract.updatedAt)}</dd>
        </div>
      </dl>

      <div className="flex justify-end">
        <ContractNextStep contract={contract} block />
      </div>
    </article>
  );
}
