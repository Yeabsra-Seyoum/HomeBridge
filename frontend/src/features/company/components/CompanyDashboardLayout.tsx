'use client';

import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import {
  DashboardShell,
  type RoleSidebarNavItem,
} from '@/components/layout/RoleSidebar';
import { useCompanyStore } from '../lib/company-store';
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

  const navItems: RoleSidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Overview',
      href: '/company',
      icon: <Icon name="overview" size={18} />,
      exact: true,
    },
    {
      id: 'profile',
      label: 'Profile',
      href: '/company/profile',
      icon: <Icon name="user" size={18} />,
    },
    {
      id: 'agents',
      label: 'Agents',
      href: '/company/agents',
      icon: <Icon name="users" size={18} />,
      badge: pendingCount,
    },
    {
      id: 'listings',
      label: 'Listings',
      href: '/company/listings',
      icon: <Icon name="building" size={18} />,
    },
  ];

  return (
    <DashboardShell
      brandHref="/"
      identity={{
        title: profile.legalName.replace(/\s+PLC$/i, ''),
        subtitle: profile.registrationNumber,
        badge: { label: 'Approved', tone: 'green' },
      }}
      navItems={navItems}
    >
      {children}
    </DashboardShell>
  );
}
