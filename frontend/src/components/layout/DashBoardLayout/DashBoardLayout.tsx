'use client';

import type { DashboardShellProps } from '../Sidebar/types';
import { DashboardShell } from './DashboardShell';

export function DashBoardLayout({
  brandHref = '/',
  identity,
  navItems,
  onSignOut,
  signOutLabel,
  children,
}: DashboardShellProps) {
  return (
    <DashboardShell
      brandHref={brandHref}
      identity={identity}
      navItems={navItems}
      onSignOut={onSignOut}
      signOutLabel={signOutLabel}
    >
      {children}
    </DashboardShell>
  );
}
