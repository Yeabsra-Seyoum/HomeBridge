import type { RoleSidebarNavItem } from '@/components/layout/RoleSidebar';
import { Icon } from '@/components/ui/Icon';

export function getCompanySidebarItems(
  pendingCount: number,
): RoleSidebarNavItem[] {
  return [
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
}
