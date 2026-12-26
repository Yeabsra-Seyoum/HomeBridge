import type { Metadata } from 'next';
import { AgentListingForm } from '@/features/agent/components/AgentListingForm';
export const metadata: Metadata = { title: 'New listing | HomeBridge' };
export default function AgentNewListingPage() {
  return <AgentListingForm />;
}
