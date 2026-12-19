import type { Metadata } from 'next';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { CompanyOverview } from '@/features/company/components/CompanyOverview';
import { getCompanyWorkspace } from '@/features/company/api/company';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Company Overview | HomeBridge',
};
export default async function CompanyOverviewPage() {
  const workspace = await getCompanyWorkspace();
  if (!workspace) {
    return (
      <AppEmptyState
        title="We couldn't load your company"
        description="Sign in again or retry in a moment. Your data is safe."
        className="py-20"
      />
    );
  }
  return (
    <CompanyOverview
      profile={workspace.profile}
      agents={workspace.agents}
      listings={workspace.listings}
    />
  );
}
