'use client';

import type { ReactNode } from 'react';
import { Building2, ClipboardList, ScrollText } from 'lucide-react';
import { DashBoardLayout } from '@/components/layout/DashBoardLayout';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { RoleSidebarNavItem } from './types';

const ADMIN_NAV_ITEMS: RoleSidebarNavItem[] = [
  {
    id: 'companies',
    label: 'Companies',
    href: '/admin/companies',
    icon: <Building2 size={18} />,
  },
  {
    id: 'listings',
    label: 'Listings Review',
    href: '/admin/listings',
    icon: <ClipboardList size={18} />,
  },
  {
    id: 'audit-log',
    label: 'Audit Log',
    href: '/admin/audit-log',
    icon: <ScrollText size={18} />,
  },
];

export function AdminDashboardLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim() || user.email
    : 'System Administrator';

  return (
    <DashBoardLayout
      brandHref="/"
      identity={{
        title: displayName,
        subtitle: 'Platform Governance',
        badge: { label: 'Super Admin', tone: 'dark' },
      }}
      navItems={ADMIN_NAV_ITEMS}
    >
      {children}
    </DashBoardLayout>
  );
}
