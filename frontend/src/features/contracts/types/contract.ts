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
  latestPayment: { amount: number; status: PaymentStatus } | null;
};
