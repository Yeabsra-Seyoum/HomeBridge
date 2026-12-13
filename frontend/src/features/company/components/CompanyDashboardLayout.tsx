'use client';

import type { ReactNode } from 'react';
import { DashBoardLayout } from '@/components/layout/DashBoardLayout';
import { useCompanyStore } from '../lib/company-store';
import { getCompanySidebarItems } from './datas/companySidebarItems';
import { VerificationStatusShell } from './VerificationStatusShell';
import { VerificationStatusView } from './VerificationStatusView';

export function CompanyDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { profile, agents } = useCompanyStore();
  const pendingCount = agents.filter(
    (agent) => agent.verificationState === 'PENDING',
  ).length;

  // FR-004 Verification-state gating: Pending or Rejected companies can only
  // view their verification status; all listing & agent actions are blocked.
  if (profile.verificationState !== 'APPROVED') {
    return (
      <VerificationStatusShell>
        <VerificationStatusView forcedState={profile.verificationState} />
      </VerificationStatusShell>
    );
  }

  return (
    <DashBoardLayout
      brandHref="/"
      identity={{
        title: profile.legalName.replace(/\s+PLC$/i, ''),
        subtitle: profile.registrationNumber,
        badge: { label: 'Approved', tone: 'green' },
      }}
      navItems={getCompanySidebarItems(pendingCount)}
    >
      {children}
    </DashBoardLayout>
  );
}

