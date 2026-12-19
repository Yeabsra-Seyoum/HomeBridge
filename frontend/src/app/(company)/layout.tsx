import { redirect } from 'next/navigation';
import { getVerificationStatus } from '@/features/company/actions/verification';
import { getPendingAgentsCount } from '@/features/company/api/company';
import { CompanyDashboardLayout } from '@/features/company/components/CompanyDashboardLayout';

// FR-004: a company that is Pending or Rejected only sees its verification
// status; every listing and agent action stays locked until an admin approves.
export default async function CompanyLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const result = await getVerificationStatus();
  if (result.ok && result.status.verificationState !== 'APPROVED') {
    redirect('/verification-status');
  }
  const company = result.ok ? result.status.company : undefined;
  const pendingAgentsCount = await getPendingAgentsCount();
  return (
    <CompanyDashboardLayout
      company={
        company
          ? {
              legalName: company.legalName,
              registrationNumber: company.registrationNumber ?? '',
            }
          : undefined
      }
      pendingAgentsCount={pendingAgentsCount}
    >
      {children}
    </CompanyDashboardLayout>
  );
}
