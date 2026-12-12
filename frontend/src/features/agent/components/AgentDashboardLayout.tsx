'use client';

import type { ReactNode } from 'react';
import { DashBoardLayout } from '@/components/layout/DashBoardLayout';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { AGENT_SIDEBAR_ITEMS } from './datas/agentSidebarItems';

export function AgentDashboardLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const displayName = user
    ? user.fullName.trim() || user.email
    : 'Verified Agent';

  return (
    <DashBoardLayout
      brandHref="/"
      identity={{
        title: displayName,
        subtitle: 'Agent Workspace',
        badge: { label: 'Agent', tone: 'blue' },
      }}
      navItems={AGENT_SIDEBAR_ITEMS}
    >
      {children}
    </DashBoardLayout>
  );
}
