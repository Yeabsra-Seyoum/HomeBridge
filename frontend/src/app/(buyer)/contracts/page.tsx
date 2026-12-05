import type { Metadata } from 'next';

import { getMyContracts } from '@/features/contracts/api/contracts';
import ContractsList from '@/features/contracts/components/ContractsList';

export const metadata: Metadata = {
  title: 'My contracts | HomeBridge',
};

export default async function ContractsPage() {
  const contracts = await getMyContracts();

  return <ContractsList contracts={contracts} />;
}
