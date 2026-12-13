import type { PaymentStatus } from '@/features/payments/types/payment';

// Mirror the Contract model in the backend Prisma schema (feature/backend-setup).
export type ContractState = 'DRAFT' | 'AWAITING_SIGNATURES' | 'SIGNED';

export type ContractType = 'RESERVATION' | 'PURCHASE';

// One row of the buyer's contracts list: the contract plus the joined fields
// the list shows (listing, agent, company, signatures and latest payment).
export type ContractSummary = {
  id: string;
  type: ContractType;
  state: ContractState;
  agreedPrice: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  listing: {
    id: string;
    title: string;
    address: string;
    imageUrl?: string;
  };
  agentName: string;
  companyName?: string;
  buyerHasSigned: boolean;
  // The latest payment made against this contract, if any.
  latestPayment: {
    id?: string;
    amount: number;
    status: PaymentStatus;
  } | null;
};

export type ContractSignature = {
  role: 'AGENT' | 'BUYER';
  signerName: string;
  // null until this person signs.
  signedAt: string | null;
};

// Everything the contract page shows. terms is the contract text, with
// paragraphs separated by blank lines.
export type ContractDetail = ContractSummary & {
  buyerName: string;
  terms: string;
  pdfUrl?: string;
  signatures: ContractSignature[];
};
