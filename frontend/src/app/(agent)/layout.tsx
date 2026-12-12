import { AgentDashboardLayout } from '@/components/layout/RoleSidebar';

export default function AgentLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AgentDashboardLayout>{children}</AgentDashboardLayout>;
}
