import { Suspense } from 'react';
import { SsoCallback } from '@/features/auth/components/SsoCallback';

export default function SsoCallbackPage() {
  return (
    <Suspense>
      <SsoCallback />
    </Suspense>
  );
}
