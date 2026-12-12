import { CheckCircle2, Clock, FileEdit, XCircle } from 'lucide-react';
import { AppBadge, type AppBadgeTone } from '@/components/Blocks/Badge';
import type { ListingState, VerificationState } from '../types/company';

const VERIFICATION_MAP: Record<
  VerificationState,
  { label: string; tone: AppBadgeTone; icon: typeof CheckCircle2 }
> = {
  APPROVED: { label: 'Approved', tone: 'green', icon: CheckCircle2 },
  PENDING: { label: 'Pending', tone: 'amber', icon: Clock },
  REJECTED: { label: 'Rejected', tone: 'red', icon: XCircle },
};

const LISTING_STATE_MAP: Record<
  ListingState,
  { label: string; tone: AppBadgeTone; icon: typeof CheckCircle2 }
> = {
  DRAFT: { label: 'Draft', tone: 'gray', icon: FileEdit },
  PENDING_REVIEW: { label: 'Pending Review', tone: 'amber', icon: Clock },
  APPROVED: { label: 'Approved', tone: 'green', icon: CheckCircle2 },
  REJECTED: { label: 'Rejected', tone: 'red', icon: XCircle },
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
  const Icon = config.icon;
  return (
    <AppBadge
      tone={config.tone}
      size={size}
      icon={<Icon size={size === 'sm' ? 12 : 14} strokeWidth={2.2} />}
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
  const Icon = config.icon;
  return (
    <AppBadge
      tone={config.tone}
      size={size}
      icon={<Icon size={size === 'sm' ? 12 : 14} strokeWidth={2.2} />}
    >
      {config.label}
    </AppBadge>
  );
}
