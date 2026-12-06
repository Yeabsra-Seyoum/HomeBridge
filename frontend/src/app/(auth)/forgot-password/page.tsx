import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ForgotPassword } from '@/features/auth/components/ForgotPassword';

export const metadata: Metadata = { title: 'Reset your password | HomeBridge' };

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <ForgotPassword />
    </Suspense>
  );
}
