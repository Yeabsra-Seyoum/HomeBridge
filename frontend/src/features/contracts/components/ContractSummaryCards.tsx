import { AppBadge } from '@/components/Blocks/Badge';
import { formatMoney, formatShortDate } from '@/lib/format';

import type { ContractDetail } from '../types/contract';
import { depositFor, DEPOSIT_RATE } from '../utils/deposit';

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function KeyTerms({ contract }: { contract: ContractDetail }) {
  const deposit = depositFor(contract.agreedPrice);
  const rows = [
    ['Agreed price', formatMoney(contract.agreedPrice, contract.currency)],
    [
      `Deposit (${Math.round(DEPOSIT_RATE * 100)}%)`,
      formatMoney(deposit, contract.currency),
    ],
    ['Deposit due', 'Within 5 days of signing'],
    ['Balance', formatMoney(contract.agreedPrice - deposit, contract.currency)],
  ];

  return (
    <section
      aria-labelledby="key-terms-title"
      className="card border border-base-content/10 bg-base-100 p-5"
    >
      <h2 id="key-terms-title" className="font-semibold">
        Key terms
      </h2>
      <dl className="mt-3 grid gap-2.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-base-content/65">{label}</dt>
            <dd className="text-right font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Signatures({ contract }: { contract: ContractDetail }) {
  return (
    <section
      aria-labelledby="signatures-title"
      className="card border border-base-content/10 bg-base-100 p-5"
    >
      <h2 id="signatures-title" className="font-semibold">
        Signatures
      </h2>
      <ul className="mt-3 grid gap-3">
        {contract.signatures.map((signature) => (
          <li key={signature.role} className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary"
            >
              {initials(signature.signerName)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">
                {signature.signerName}
                {signature.role === 'BUYER' && ' (you)'}
              </span>
              <span className="block truncate text-xs text-base-content/60">
                {signature.role === 'AGENT'
                  ? `Agent${contract.companyName ? ` · ${contract.companyName}` : ''}`
                  : 'Buyer'}
              </span>
            </span>
            {signature.signedAt ? (
              <AppBadge size="sm" tone="green">
                Signed {formatShortDate(signature.signedAt)}
              </AppBadge>
            ) : (
              <AppBadge size="sm" tone="amber">
                Waiting
              </AppBadge>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
