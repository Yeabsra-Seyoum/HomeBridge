import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/Blocks/Skeleton';
import { AdminListingsView } from '@/features/admin/components/AdminListingsView';

export const metadata: Metadata = {
  title: 'Listing Reviews | HomeBridge Admin',
};

export default function AdminListingsPage() {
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
      <AdminListingsView />
    </Suspense>
  );
}
