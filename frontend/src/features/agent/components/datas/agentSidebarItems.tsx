import type { RoleSidebarNavItem } from '@/components/layout/Sidebar';
import { Icon } from '@/components/ui/Icon';

export const AGENT_SIDEBAR_ITEMS: RoleSidebarNavItem[] = [
  {
    id: 'listings',
    label: 'My Listings',
    href: '/agent/listings',
    icon: <Icon name="home" size={18} />,
    exact: true,
  },
  {
    id: 'new-listing',
    label: 'Create Listing',
    href: '/agent/listings/new',
    icon: <Icon name="plus-circle" size={18} />,
  },
  {
    id: 'messages',
    label: 'Messages',
    href: '/agent/messages',
    icon: <Icon name="messages" size={18} />,
  },
  {
    id: 'contracts',
    label: 'Contracts',
    href: '/agent/contracts',
    icon: <Icon name="file-text" size={18} />,
  },
  {
    id: 'verification',
    label: 'Verification Status',
    href: '/verification-status',
    icon: <Icon name="shield" size={18} />,
  },
];
