import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { getContract } from '@/features/contracts/api/contracts';
import ContractDetailView from '@/features/contracts/components/ContractDetailView';
import { contractReference } from '@/features/contracts/utils/contract-view';

type ContractPageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({
  params,
}: ContractPageProps): Promise<Metadata> {
  const { id } = await params;
  return { title: `Contract ${contractReference(id)} | HomeBridge` };
}

export default async function ContractPage({ params }: ContractPageProps) {
  const { id } = await params;
  const contract = await getContract(id);
  if (!contract) notFound();

  return <ContractDetailView initialContract={contract} />;
}
