import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/Blocks/Skeleton';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { CompanyListingsView } from '@/features/company/components/CompanyListingsView';
import { getCompanyListings } from '@/features/company/api/company';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Company Listings | HomeBridge',
};
export default async function CompanyListingsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4">
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      }
    >
      <CompanyListingsLoader />
    </Suspense>
  );
}
async function CompanyListingsLoader() {
  const listings = await getCompanyListings();
  if (listings.length === 0) {
    return (
      <AppEmptyState
        title="No listings yet"
        description="Your company's agents create listings; every state (draft, in review, live) appears here."
        className="py-20"
      />
    );
  }
  return <CompanyListingsView listings={listings} />;
}
