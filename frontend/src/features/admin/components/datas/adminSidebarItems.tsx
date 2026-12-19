import type { RoleSidebarNavItem } from '@/components/layout/Sidebar';
import { Icon } from '@/components/ui/Icon';

export const ADMIN_SIDEBAR_ITEMS: RoleSidebarNavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    href: '/admin',
    icon: <Icon name="overview" size={18} />,
    exact: true,
  },
  {
    id: 'companies',
    label: 'Company Verification',
    href: '/admin/companies',
    icon: <Icon name="building" size={18} />,
  },
  {
    id: 'listings',
    label: 'Listing Reviews',
    href: '/admin/listings',
    icon: <Icon name="clipboard-list" size={18} />,
  },
  {
    id: 'users',
    label: 'User Management',
    href: '/admin/users',
    icon: <Icon name="users" size={18} />,
  },
  {
    id: 'audit-log',
    label: 'Audit Logs',
    href: '/admin/audit-log',
    icon: <Icon name="scroll-text" size={18} />,
  },
];
