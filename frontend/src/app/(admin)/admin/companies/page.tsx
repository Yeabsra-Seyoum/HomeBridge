import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/Blocks/Skeleton';
import { AdminCompaniesView } from '@/features/admin/components/AdminCompaniesView';

export const metadata: Metadata = {
  title: 'Company Verification | HomeBridge Admin',
};

export default function AdminCompaniesPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      }
    >
      <AdminCompaniesView />
    </Suspense>
  );
}
