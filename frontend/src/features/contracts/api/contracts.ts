// Buyer/agent/company contract data backed by GET /contracts and
// GET /contracts/:id. Payment status per contract comes from GET /payments so
// the list can show the latest deposit state. Falls back to empty data when
// the backend is unreachable rather than showing demo contracts as real ones.
import type {
  BackendContract,
  BackendPaginated,
  BackendPayment,
} from '@/types/backend';
import { getServerToken, serverGetPage } from '@/lib/server/api';
import type {
  ContractDetail,
  ContractSignature,
  ContractSummary,
} from '../types/contract';

function listingOf(contract: BackendContract): ContractSummary['listing'] {
  const image = contract.listing?.images?.[0]?.fileRef;
  return {
    id: contract.listing?.id ?? contract.listingId,
    title: contract.listing?.title ?? 'HomeBridge listing',
    address: [
      contract.listing?.areaOrAddress,
      contract.listing?.subCity,
      contract.listing?.city,
    ]
      .filter(Boolean)
      .join(', '),
    imageUrl:
      image && /^https?:\/\//.test(image) ? image : undefined,
  };
}

function latestPaymentFor(
  payments: BackendPayment[],
  contractId: string,
): ContractSummary['latestPayment'] {
  const forContract = payments
    .filter((payment) => payment.contractId === contractId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const payment = forContract[0];
  if (!payment) return null;
  return {
    id: payment.id,
    amount: Number(payment.amount),
    status: payment.status,
  };
}

function toSummary(
  contract: BackendContract,
  payments: BackendPayment[],
): ContractSummary {
  return {
    id: contract.id,
    type: contract.type,
    state: contract.state,
    agreedPrice: Number(contract.agreedPrice),
    currency: 'ETB',
    createdAt: contract.createdAt,
    updatedAt: contract.updatedAt,
    listing: listingOf(contract),
    agentName: contract.agent?.fullName ?? 'HomeBridge agent',
    companyName: contract.company?.legalName ?? undefined,
    buyerHasSigned: contract.signatureStatus?.buyerSigned ?? false,
    latestPayment: latestPaymentFor(payments, contract.id),
  };
}

export async function getMyContracts(): Promise<ContractSummary[]> {
  const token = await getServerToken();
  if (!token) return [];
  const [contractsPage, paymentsPage] = await Promise.all([
    serverGetPage<BackendContract>('contracts', { page: 1, limit: 50 }, token),
    serverGetPage<BackendPayment>('payments', { page: 1, limit: 100 }, token),
  ]);
  return contractsPage.items.map((contract) =>
    toSummary(contract, paymentsPage.items),
  );
}

function signaturesOf(contract: BackendContract): ContractSignature[] {
  return [
    {
      role: 'AGENT',
      signerName: contract.agent?.fullName ?? 'Listing agent',
      signedAt:
        contract.signatureStatus?.agentSigned
          ? (contract.signedAt ?? contract.updatedAt)
          : null,
    },
    {
      role: 'BUYER',
      signerName: contract.buyer?.fullName ?? 'Buyer',
      signedAt:
        contract.signatureStatus?.buyerSigned
          ? (contract.signedAt ?? contract.updatedAt)
          : null,
    },
  ];
}

// Returns null when there is no such contract (or the backend is down).
export async function getContract(
  id: string,
): Promise<ContractDetail | null> {
  const token = await getServerToken();
  if (!token) return null;
  const [detail, paymentsPage] = await Promise.all([
    serverGetPage<BackendContract>('contracts', { page: 1, limit: 50 }, token).then(
      (page) => page.items.find((contract) => contract.id === id) ?? null,
    ),
    serverGetPage<BackendPayment>('payments', { page: 1, limit: 100 }, token),
  ]);
  if (!detail) return null;
  return {
    ...toSummary(detail, paymentsPage.items),
    buyerName: detail.buyer?.fullName ?? 'Buyer',
    terms: detail.terms,
    pdfUrl: `/api/contracts/${id}/pdf`,
    signatures: signaturesOf(detail),
  };
}
