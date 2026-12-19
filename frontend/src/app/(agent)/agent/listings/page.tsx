import type { Metadata } from 'next';
import { AgentListingsView } from '@/features/agent/components/AgentListingsView';
import { getMyAgentListings } from '@/features/agent/api/listings';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My listings | HomeBridge' };
// GET /listings/my/listings returns the agent's listings in every state.
export default async function AgentListingsPage() {
  const listings = await getMyAgentListings();
  return <AgentListingsView listings={listings} />;
}
