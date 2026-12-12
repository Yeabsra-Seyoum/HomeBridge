import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/Blocks/Skeleton';
import { CompanyListingsView } from '@/features/company/components/CompanyListingsView';

export const metadata: Metadata = {
  title: 'Company Listings | HomeBridge',
};

export default function CompanyListingsPage() {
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
      <CompanyListingsView />
    </Suspense>
  );
}
