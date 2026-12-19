import type { Metadata } from 'next';
import { AgentNewListingForm } from '@/features/agent/components/AgentNewListingForm';
export const metadata: Metadata = { title: 'New listing | HomeBridge' };
export default function AgentNewListingPage() {
  return <AgentNewListingForm />;
}
