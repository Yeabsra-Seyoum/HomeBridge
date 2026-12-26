import { redirect } from 'next/navigation';
import { AgentDashboardLayout } from '@/features/agent/components/AgentDashboardLayout';
import { getVerificationStatus } from '@/features/company/actions/verification';

// FR-004: an agent that is Pending or Rejected only sees their verification
// status; listings and chat stay locked until their company approves them.
export default async function AgentLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const result = await getVerificationStatus();
  if (result.ok && result.status.verificationState !== 'APPROVED') {
    redirect('/verification-status');
  }
  return <AgentDashboardLayout>{children}</AgentDashboardLayout>;
}
