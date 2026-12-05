import MessagesWorkspace from '@/features/messages/components/MessagesWorkspace';
import { getMyContracts } from '@/features/contracts/api/contracts';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const contracts = await getMyContracts();
  const dawitContract = contracts.find(
    (contract) => contract.agentName === 'Dawit Bekele',
  ) ?? null;

  return <MessagesWorkspace contract={dawitContract} />;
}
