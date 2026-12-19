import type { Metadata } from 'next';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { CompanyProfileView } from '@/features/company/components/CompanyProfileView';
import { getCompanyProfile } from '@/features/company/api/company';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Company Profile | HomeBridge',
};
export default async function CompanyProfilePage() {
  const profile = await getCompanyProfile();
  if (!profile) {
    return (
      <AppEmptyState
        title="We couldn't load your company profile"
        description="Sign in again or retry in a moment."
        className="py-20"
      />
    );
  }
  return <CompanyProfileView profile={profile} />;
}
