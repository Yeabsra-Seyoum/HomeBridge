'use client';

import type { ReactNode } from 'react';
import { DashBoardLayout } from '@/components/layout/DashBoardLayout';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ADMIN_SIDEBAR_ITEMS } from './datas/adminSidebarItems';

export function AdminDashboardLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const displayName = user
    ? user.fullName.trim() || user.email
    : 'System Administrator';

  return (
    <DashBoardLayout
      brandHref="/"
      identity={{
        title: displayName,
        subtitle: 'Platform Governance',
        badge: { label: 'Super Admin', tone: 'dark' },
      }}
      navItems={ADMIN_SIDEBAR_ITEMS}
    >
      {children}
    </DashBoardLayout>
  );
}
