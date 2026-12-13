import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RegisterForm } from '@/features/auth/components/RegisterForm';

export const metadata: Metadata = {
  title: 'Create your buyer account | HomeBridge',
};

export default function RegisterBuyerPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
