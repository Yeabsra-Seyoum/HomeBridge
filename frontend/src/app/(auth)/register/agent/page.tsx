import type { Metadata } from 'next';
import { AgentRegisterForm } from '@/features/agent/components/AgentRegisterForm';

export const metadata: Metadata = {
  title: 'Register as an agent | HomeBridge',
};

export default function RegisterAgentPage() {
  return <AgentRegisterForm />;
}
