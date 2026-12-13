import type { Metadata } from 'next';

import { getMyContracts } from '@/features/contracts/api/contracts';
import ContractsList from '@/features/contracts/components/ContractsList';

// Contracts change as the buyer signs and pays, so never serve a cached copy.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My contracts | HomeBridge',
};

export default async function ContractsPage() {
  const contracts = await getMyContracts();

  return <ContractsList contracts={contracts} />;
}
