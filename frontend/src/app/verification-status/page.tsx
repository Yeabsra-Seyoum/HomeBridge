import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ROLE_HOME } from '@/features/auth/lib/role-home';
import { getVerificationStatus } from '@/features/company/actions/verification';
import { VerificationStatusView } from '@/features/company/components/VerificationStatusView';

export const metadata: Metadata = {
  title: 'Verification Status | HomeBridge',
};

export default async function VerificationStatusPage() {
  const result = await getVerificationStatus();

  if (!result.ok && result.status === 401) {
    redirect(`/login?next=${encodeURIComponent('/verification-status')}`);
  }
  // Buyers and admins are never verified.
  if (result.ok && !result.status.verificationRequired) {
    redirect(ROLE_HOME[result.status.role]);
  }

  return (
    <VerificationStatusView
      status={result.ok ? result.status : null}
      errorMessage={result.ok ? undefined : result.message}
    />
  );
}
