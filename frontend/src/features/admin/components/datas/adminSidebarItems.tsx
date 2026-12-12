import type { RoleSidebarNavItem } from '@/components/layout/Sidebar';
import { Icon } from '@/components/ui/Icon';

export const ADMIN_SIDEBAR_ITEMS: RoleSidebarNavItem[] = [
  {
    id: 'companies',
    label: 'Companies',
    href: '/admin/companies',
    icon: <Icon name="building" size={18} />,
  },
  {
    id: 'listings',
    label: 'Listings Review',
    href: '/admin/listings',
    icon: <Icon name="clipboard-list" size={18} />,
  },
  {
    id: 'audit-log',
    label: 'Audit Log',
    href: '/admin/audit-log',
    icon: <Icon name="scroll-text" size={18} />,
  },
];
