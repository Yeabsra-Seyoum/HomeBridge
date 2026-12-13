import { AgentDashboardLayout } from '@/features/agent/components/AgentDashboardLayout';

export default function AgentLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AgentDashboardLayout>{children}</AgentDashboardLayout>;
}
