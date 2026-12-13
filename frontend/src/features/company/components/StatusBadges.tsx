import { AppBadge, type AppBadgeTone } from '@/components/Blocks/Badge';
import { Icon, type IconName } from '@/components/ui/Icon';
import type { ListingState, VerificationState } from '../types/company';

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
