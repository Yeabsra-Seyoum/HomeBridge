'use client';

import { ChevronRight, Download, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { AppBadge } from '@/components/Blocks/Badge';
import { AppButton } from '@/components/Blocks/Button';
import { AppStatusTimeline } from '@/components/Blocks/StatusTimeline';
import { formatShortDate } from '@/lib/format';

import type { ContractDetail } from '../types/contract';
import {
  contractReference,
  getContractTimeline,
  getContractView,
} from '../utils/contract-view';
import ContractActionPanel from './ContractActionPanel';
import ContractDocument from './ContractDocument';
import { KeyTerms, Signatures } from './ContractSummaryCards';

const agreementTitle = {
  PURCHASE: 'Purchase agreement',
  RESERVATION: 'Reservation agreement',
} as const;

// Adds the buyer's signature. Once the agent has signed too, the contract
// becomes SIGNED and the deposit payment unlocks.
function withBuyerSignature(
  contract: ContractDetail,
  signedAt: string,
): ContractDetail {
  const signatures = contract.signatures.map((signature) =>
    signature.role === 'BUYER' ? { ...signature, signedAt } : signature,
  );
  const everyoneSigned = signatures.every((signature) => signature.signedAt);

  return {
    ...contract,
    signatures,
    buyerHasSigned: true,
    state: everyoneSigned ? 'SIGNED' : contract.state,
    updatedAt: signedAt,
  };
}

export default function ContractDetailView({
  initialContract,
}: {
  initialContract: ContractDetail;
}) {
  const [contract, setContract] = useState(initialContract);
  const [justSigned, setJustSigned] = useState(false);

  const view = getContractView(contract);
  const timeline = getContractTimeline(contract);
  const reference = contractReference(contract.id);

  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1200px] pt-2 pb-16 max-[520px]:w-[calc(100%-20px)]">
      <nav aria-label="Breadcrumb" className="text-sm">
        <ol className="flex items-center gap-1.5 text-base-content/60">
          <li>
            <Link href="/contracts" className="hover:text-primary">
              My contracts
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight size={14} />
          </li>
          <li aria-current="page" className="font-medium text-base-content">
            {reference}
          </li>
        </ol>
      </nav>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[clamp(24px,3vw,32px)] font-extrabold tracking-tight">
              {agreementTitle[contract.type]}
            </h1>
            <AppBadge tone={view.tone}>{view.statusLabel}</AppBadge>
          </div>
          <p className="mt-1 text-sm text-base-content/65">
            {contract.listing.title} · {contract.listing.address} · created{' '}
            {formatShortDate(contract.createdAt)} by {contract.agentName}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {contract.pdfUrl && (
            <AppButton
              href={contract.pdfUrl}
              variant="secondary"
              size="sm"
              className="gap-2 rounded-lg"
            >
              <Download aria-hidden="true" size={16} />
              Download PDF
            </AppButton>
          )}
          <AppButton
            href={`/messages?contractId=${contract.id}`}
            variant="secondary"
            size="sm"
            className="gap-2 rounded-lg"
          >
            <MessageCircle aria-hidden="true" size={16} />
            Message agent
          </AppButton>
        </div>
      </div>

      <div className="card mt-6 border border-base-content/10 bg-base-100 px-5 py-6">
        <AppStatusTimeline
          steps={timeline.steps}
          current={timeline.current}
          cancelled={timeline.cancelled}
          orientation="responsive"
          aria-label="Contract progress"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* On phones the summary and the sign box come before the document. */}
        <div className="grid grid-cols-1 gap-4 lg:order-last">
          <KeyTerms contract={contract} />
          <Signatures contract={contract} />
          <ContractActionPanel
            contract={contract}
            justSigned={justSigned}
            onSigned={(signedAt) => {
              setContract((current) => withBuyerSignature(current, signedAt));
              setJustSigned(true);
            }}
          />
        </div>
        <ContractDocument contract={contract} />
      </div>
    </div>
  );
}
