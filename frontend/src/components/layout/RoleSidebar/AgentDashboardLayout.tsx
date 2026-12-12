'use client';

import type { ReactNode } from 'react';
import {
  FileText,
  Home,
  MessageCircle,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import {
  DashboardShell,
  type RoleSidebarNavItem,
} from '@/components/layout/RoleSidebar';
import { useAuth } from '@/features/auth/hooks/useAuth';

const AGENT_NAV_ITEMS: RoleSidebarNavItem[] = [
  {
    id: 'listings',
    label: 'My Listings',
    href: '/agent/listings',
    icon: <Home size={18} />,
    exact: true,
  },
  {
    id: 'new-listing',
    label: 'Create Listing',
    href: '/agent/listings/new',
    icon: <PlusCircle size={18} />,
  },
  {
    id: 'messages',
    label: 'Messages',
    href: '/agent/messages',
    icon: <MessageCircle size={18} />,
  },
  {
    id: 'contracts',
    label: 'Contracts',
    href: '/agent/contracts',
    icon: <FileText size={18} />,
  },
  {
    id: 'verification',
    label: 'Verification Status',
    href: '/verification-status',
    icon: <ShieldCheck size={18} />,
  },
];

export function AgentDashboardLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim() || user.email
    : 'Verified Agent';

  return (
    <DashboardShell
      brandHref="/"
      identity={{
        title: displayName,
        subtitle: 'Agent Workspace',
        badge: { label: 'Agent', tone: 'blue' },
      }}
      navItems={AGENT_NAV_ITEMS}
    >
      {children}
    </DashboardShell>
  );
}
