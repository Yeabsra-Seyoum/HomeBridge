import type { ReactNode } from 'react';
import type { AppBadgeTone } from '@/components/Blocks/Badge';

export interface RoleSidebarNavItem {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  badge?: number | string;
  /** Match only the exact pathname instead of sub-routes. */
  exact?: boolean;
}

export interface RoleSidebarIdentity {
  title: string;
  subtitle?: string;
  badge?: {
    label: string;
    tone: AppBadgeTone;
  };
}

export interface RoleSidebarProps {
  brandHref?: string;
  identity?: RoleSidebarIdentity;
  navItems: RoleSidebarNavItem[];
  onSignOut?: () => void | Promise<void>;
  signOutLabel?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  /** Optional mobile drawer close callback when embedded inside DashboardShell. */
  onNavigate?: () => void;
  className?: string;
}

export interface DashboardShellProps {
  brandHref?: string;
  identity?: RoleSidebarIdentity;
  navItems: RoleSidebarNavItem[];
  onSignOut?: () => void | Promise<void>;
  signOutLabel?: string;
  children: ReactNode;
}
