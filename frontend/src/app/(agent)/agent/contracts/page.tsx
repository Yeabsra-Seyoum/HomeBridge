import type { Metadata } from 'next';
import { getMyContracts } from '@/features/contracts/api/contracts';
import ContractsList from '@/features/contracts/components/ContractsList';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My contracts | HomeBridge' };
// GET /contracts is role-scoped: an agent sees the contracts tied to their
// listings, with the same rows the buyer's contract list renders.
export default async function AgentContractsPage() {
  const contracts = await getMyContracts();
  return <ContractsList contracts={contracts} />;
}
