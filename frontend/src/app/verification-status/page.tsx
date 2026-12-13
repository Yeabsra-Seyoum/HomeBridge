import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/Blocks/Skeleton';
import { VerificationStatusView } from '@/features/company/components/VerificationStatusView';

export const metadata: Metadata = {
  title: 'Verification Status | HomeBridge',
};

export default function VerificationStatusPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 w-full max-w-xl rounded-xl" />}>
      <VerificationStatusView />
    </Suspense>
  );
}
