import { AppBadge, type AppBadgeTone } from '@/components/Blocks/Badge';
import { Icon, type IconName } from '@/components/ui/Icon';
import type { Role } from '@/types/auth';
import type { ListingState, VerificationState } from '../types/admin';

const VERIFICATION_MAP: Record<
  VerificationState,
  { label: string; tone: AppBadgeTone; icon: IconName }
> = {
  APPROVED: { label: 'Approved', tone: 'green', icon: 'check-circle' },
  PENDING: { label: 'Pending', tone: 'amber', icon: 'clock' },
  REJECTED: { label: 'Rejected', tone: 'red', icon: 'x-circle' },
};

const LISTING_STATE_MAP: Record<
  ListingState,
  { label: string; tone: AppBadgeTone; icon: IconName }
> = {
  DRAFT: { label: 'Draft', tone: 'gray', icon: 'file-edit' },
  PENDING_REVIEW: { label: 'Pending Review', tone: 'amber', icon: 'clock' },
  APPROVED: { label: 'Approved', tone: 'green', icon: 'check-circle' },
  REJECTED: { label: 'Rejected', tone: 'red', icon: 'x-circle' },
};

const ROLE_MAP: Record<
  Role,
  { label: string; tone: AppBadgeTone; icon: IconName }
> = {
  BUYER: { label: 'Buyer', tone: 'blue', icon: 'user' },
  AGENT: { label: 'Agent', tone: 'amber', icon: 'badge-check' },
  COMPANY: { label: 'Company', tone: 'green', icon: 'building' },
  ADMIN: { label: 'Admin', tone: 'dark', icon: 'shield' },
};

export function VerificationStateBadge({
  state,
  labelOverride,
  size = 'sm',
}: {
  state: VerificationState;
  labelOverride?: string;
  size?: 'sm' | 'md';
}) {
  const config = VERIFICATION_MAP[state];
  return (
    <AppBadge
      tone={config.tone}
      size={size}
      icon={
        <Icon
          name={config.icon}
          size={size === 'sm' ? 12 : 14}
          strokeWidth={2.2}
        />
      }
    >
      {labelOverride ?? config.label}
    </AppBadge>
  );
}

export function ListingStateBadge({
  state,
  size = 'sm',
}: {
  state: ListingState;
  size?: 'sm' | 'md';
}) {
  const config = LISTING_STATE_MAP[state];
  return (
    <AppBadge
      tone={config.tone}
      size={size}
      icon={
        <Icon
          name={config.icon}
          size={size === 'sm' ? 12 : 14}
          strokeWidth={2.2}
        />
      }
    >
      {config.label}
    </AppBadge>
  );
}

export function RoleBadge({
  role,
  size = 'sm',
}: {
  role: Role;
  size?: 'sm' | 'md';
}) {
  const config = ROLE_MAP[role];
  return (
    <AppBadge
      tone={config.tone}
      size={size}
      icon={
        <Icon
          name={config.icon}
          size={size === 'sm' ? 12 : 14}
          strokeWidth={2.2}
        />
      }
    >
      {config.label}
    </AppBadge>
  );
}

export function UserStatusBadge({
  deactivated,
  size = 'sm',
}: {
  deactivated?: boolean;
  size?: 'sm' | 'md';
}) {
  return (
    <AppBadge
      tone={deactivated ? 'red' : 'green'}
      size={size}
      icon={
        <Icon
          name={deactivated ? 'x-circle' : 'check-circle'}
          size={size === 'sm' ? 12 : 14}
          strokeWidth={2.2}
        />
      }
    >
      {deactivated ? 'Deactivated' : 'Active'}
    </AppBadge>
  );
}

function getAuditActionTone(action: string): AppBadgeTone {
  const upper = action.toUpperCase();
  if (upper.includes('APPROVED')) return 'green';
  if (upper.includes('REJECTED') || upper.includes('REVOKED') || upper.includes('DEACTIVATED')) {
    return 'red';
  }
  if (upper.includes('SUBMITTED') || upper.includes('RESUBMITTED')) return 'amber';
  if (upper.includes('ARCHIVED')) return 'gray';
  return 'blue';
}

export function AuditActionBadge({
  action,
  size = 'sm',
}: {
  action: string;
  size?: 'sm' | 'md';
}) {
  const label = action
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');

  return (
    <AppBadge tone={getAuditActionTone(action)} size={size}>
      {label}
    </AppBadge>
  );
}
