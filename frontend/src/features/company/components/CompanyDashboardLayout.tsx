'use client';

import type { ReactNode } from 'react';
import { DashBoardLayout } from '@/components/layout/DashBoardLayout';
import { useCompanyStore } from '../lib/company-store';
import { getCompanySidebarItems } from './datas/companySidebarItems';

// Pending and Rejected companies never get here: app/(company)/layout.tsx
// sends them to /verification-status (FR-004).
export function CompanyDashboardLayout({
  company,
  children,
}: {
  company?: { legalName: string; registrationNumber: string };
  children: ReactNode;
}) {
  const { profile, agents } = useCompanyStore();
  const pendingCount = agents.filter(
    (agent) => agent.verificationState === 'PENDING',
  ).length;
  const identity = company ?? profile;

  return (
    <DashBoardLayout
      brandHref="/"
      identity={{
        title: identity.legalName.replace(/\s+PLC$/i, ''),
        subtitle: identity.registrationNumber,
        badge: { label: 'Approved', tone: 'green' },
      }}
      navItems={getCompanySidebarItems(pendingCount)}
    >
      {children}
    </DashBoardLayout>
  );
}
