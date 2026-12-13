import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/Blocks/Skeleton';
import { CompanyAgentsView } from '@/features/company/components/CompanyAgentsView';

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
      <CompanyAgentsView />
    </Suspense>
  );
}
