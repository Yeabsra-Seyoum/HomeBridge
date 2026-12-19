'use client';

import type { ReactNode } from 'react';
import { DashBoardLayout } from '@/components/layout/DashBoardLayout';
import { getCompanySidebarItems } from './datas/companySidebarItems';

// Pending and Rejected companies never get here: app/(company)/layout.tsx
// sends them to /verification-status (FR-004).
export function CompanyDashboardLayout({
  company,
  pendingAgentsCount = 0,
  children,
}: {
  company?: { legalName: string; registrationNumber: string };
  pendingAgentsCount?: number;
  children: ReactNode;
}) {
  const identity = company ?? {
    legalName: 'Company workspace',
    registrationNumber: 'Approved company',
  };
  return (
    <DashBoardLayout
      brandHref="/"
      identity={{
        title: identity.legalName.replace(/\s+PLC$/i, ''),
        subtitle: identity.registrationNumber,
        badge: { label: 'Approved', tone: 'green' },
      }}
      navItems={getCompanySidebarItems(pendingAgentsCount)}
    >
      {children}
    </DashBoardLayout>
  );
}
