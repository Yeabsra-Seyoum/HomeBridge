import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/Blocks/Skeleton';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { CompanyAgentsView } from '@/features/company/components/CompanyAgentsView';
import {
  getCompanyAgents,
  getCompanyProfile,
} from '@/features/company/api/company';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Company Agents | HomeBridge',
};
export default function CompanyAgentsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4">
          <Skeleton className="h-9 w-44" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
        </div>
      }
    >
      <CompanyAgentsLoader />
    </Suspense>
  );
}
async function CompanyAgentsLoader() {
  const [profile, agents] = await Promise.all([
    getCompanyProfile(),
    getCompanyAgents(),
  ]);
  if (!profile) {
    return (
      <AppEmptyState
        title="We couldn't load your agents"
        description="Sign in again or retry in a moment."
        className="py-20"
      />
    );
  }
  return <CompanyAgentsView legalName={profile.legalName} agents={agents} />;
}
