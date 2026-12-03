import { Suspense } from 'react';
import { ContinueRouter } from '@/features/auth/components/ContinueRouter';

export default function ContinuePage() {
  return (
    <Suspense>
      <ContinueRouter />
    </Suspense>
  );
}
