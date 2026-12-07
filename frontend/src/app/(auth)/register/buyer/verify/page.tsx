import type { Metadata } from 'next';
import { VerifyEmail } from '@/features/auth/components/VerifyEmail';

export const metadata: Metadata = { title: 'Verify your email | HomeBridge' };

export default function VerifyEmailPage() {
  return <VerifyEmail />;
}
