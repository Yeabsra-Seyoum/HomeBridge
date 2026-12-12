import { AgentDashboardLayout } from '@/components/layout/Sidebar';

export default function AgentLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AgentDashboardLayout>{children}</AgentDashboardLayout>;
}
