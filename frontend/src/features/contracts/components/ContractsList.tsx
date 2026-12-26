'use client';

import { ArrowRight, FilePenLine, FileText, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';

import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';

import type { ContractSummary } from '../types/contract';
import {
  contractReference,
  withViewsSorted,
  type ContractGroup,
  type ContractWithView,
} from '../utils/contract-view';
import ContractCard from './ContractCard';
import ContractsTable from './ContractsTable';

type Filter = 'all' | ContractGroup;

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'action', label: 'Needs action' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
];

function matchesSearch(contract: ContractWithView, query: string) {
  const text = [
    contract.listing.title,
    contract.listing.address,
    contract.agentName,
    contract.companyName ?? '',
    contractReference(contract.id),
  ]
    .join(' ')
    .toLowerCase();
  return text.includes(query.trim().toLowerCase());
}

function AttentionBanner({ contract }: { contract: ContractWithView }) {
  const { attention, nextStep } = contract.view;
  if (!attention || !nextStep.href) return null;

  const isPayment = nextStep.href.startsWith('/payments');
  const BannerIcon = isPayment ? Wallet : FilePenLine;

  return (
    <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-800 [[data-theme=dark]_&]:text-amber-400"
        >
          <BannerIcon size={20} />
        </span>
        <div>
          <p className="font-semibold">{attention.title}</p>
          <p className="mt-0.5 text-sm text-base-content/70">
            {attention.description}
          </p>
        </div>
      </div>
      <AppButton
        href={nextStep.href}
        size="sm"
        className="shrink-0 gap-2 rounded-lg"
      >
        {isPayment ? nextStep.label : 'Review and sign'}
        <ArrowRight aria-hidden="true" size={16} />
      </AppButton>
    </div>
  );
}

function NoContracts() {
  return (
    <div className="card mt-8 items-center gap-3 border border-dashed border-base-content/20 bg-base-100 px-6 py-14 text-center">
      <span
        aria-hidden="true"
        className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary"
      >
        <FileText size={22} />
      </span>
      <h2 className="text-lg font-bold">No contracts yet</h2>
      <p className="max-w-sm text-sm text-base-content/65">
        When an agent sends you a contract, it appears here.
      </p>
      <AppButton href="/messages" size="sm" className="mt-2 rounded-lg">
        Go to messages
      </AppButton>
    </div>
  );
}

export default function ContractsList({
  contracts,
}: {
  contracts: ContractSummary[];
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const sorted = useMemo(() => withViewsSorted(contracts), [contracts]);
  const needsAction = sorted.filter((c) => c.view.group === 'action');

  const counts: Record<Filter, number> = {
    all: sorted.length,
    action: needsAction.length,
    active: sorted.filter((c) => c.view.group === 'active').length,
    completed: sorted.filter((c) => c.view.group === 'completed').length,
  };

  const visible = sorted.filter(
    (contract) =>
      (filter === 'all' || contract.view.group === filter) &&
      matchesSearch(contract, query),
  );

  return (
    <section
      aria-labelledby="contracts-title"
      className="mx-auto w-[calc(100%-32px)] max-w-[1200px] pt-4 pb-16 max-[520px]:w-[calc(100%-20px)]"
    >
      <h1
        id="contracts-title"
        className="text-[clamp(26px,3vw,34px)] font-extrabold tracking-tight"
      >
        My contracts
      </h1>
      <p className="mt-1 text-sm text-base-content/60">
        {sorted.length} {sorted.length === 1 ? 'contract' : 'contracts'}
        {needsAction.length > 0 &&
          ` · ${needsAction.length} ${needsAction.length === 1 ? 'needs' : 'need'} your action`}
      </p>

      {sorted.length === 0 ? (
        <NoContracts />
      ) : (
        <>
          {needsAction[0] && <AttentionBanner contract={needsAction[0]} />}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter contracts"
              className="flex flex-wrap gap-2"
            >
              {filters.map((item) => {
                const selected = filter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFilter(item.value)}
                    className={`btn btn-sm gap-1.5 rounded-full shadow-none ${
                      selected
                        ? 'btn-primary'
                        : 'border-base-content/15 bg-base-100 font-medium hover:border-primary/50 hover:bg-primary/10'
                    }`}
                  >
                    {item.label}
                    <span
                      className={`text-xs tabular-nums ${selected ? 'opacity-90' : 'text-base-content/60'}`}
                    >
                      {counts[item.value]}
                    </span>
                  </button>
                );
              })}
            </div>
            <AppInput
              type="search"
              size="sm"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search contracts"
              aria-label="Search contracts"
              wrapperClassName="w-full sm:w-64"
              className="w-full sm:w-64"
            />
          </div>

          <div className="mt-4 hidden md:block">
            <ContractsTable contracts={visible} />
          </div>

          <div className="mt-4 md:hidden">
            {visible.length > 0 ? (
              <ul className="grid gap-3">
                {visible.map((contract) => (
                  <li key={contract.id} className="min-w-0">
                    <ContractCard contract={contract} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="card border border-base-content/10 bg-base-100 p-6 text-center text-sm text-base-content/65">
                No contracts here. Try another filter or a different search.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
