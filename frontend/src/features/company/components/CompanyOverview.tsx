'use client';

import Link from 'next/link';
import { AppBox } from '@/components/Blocks/Box';
import { Icon, type IconName } from '@/components/ui/Icon';
import type {
  CompanyAgent,
  CompanyListing,
  CompanyProfile,
} from '../types/company';
import { VerificationStateBadge } from './StatusBadges';

export function CompanyOverview({
  profile,
  agents,
  listings,
}: {
  profile: CompanyProfile;
  agents: CompanyAgent[];
  listings: CompanyListing[];
}) {

  const pendingAgents = agents.filter(
    (agent) => agent.verificationState === 'PENDING',
  );
  const approvedAgents = agents.filter(
    (agent) => agent.verificationState === 'APPROVED',
  );

  const draftCount = listings.filter((l) => l.state === 'DRAFT').length;
  const pendingReviewCount = listings.filter(
    (l) => l.state === 'PENDING_REVIEW',
  ).length;
  const approvedCount = listings.filter((l) => l.state === 'APPROVED').length;
  const rejectedCount = listings.filter((l) => l.state === 'REJECTED').length;

  const listingStatusCards: {
    label: string;
    count: number;
    href: string;
    tone: string;
    icon: IconName;
  }[] = [
    {
      label: 'Draft',
      count: draftCount,
      href: '/company/listings?status=DRAFT',
      tone: 'bg-base-content/8 text-base-content/75',
      icon: 'file-edit',
    },
    {
      label: 'Pending Review',
      count: pendingReviewCount,
      href: '/company/listings?status=PENDING_REVIEW',
      tone: 'bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-400',
      icon: 'clock',
    },
    {
      label: 'Approved',
      count: approvedCount,
      href: '/company/listings?status=APPROVED',
      tone: 'bg-green-600/12 text-green-700 [[data-theme=dark]_&]:text-green-400',
      icon: 'check-circle',
    },
    {
      label: 'Rejected',
      count: rejectedCount,
      href: '/company/listings?status=REJECTED',
      tone: 'bg-red-600/12 text-red-700 [[data-theme=dark]_&]:text-red-400',
      icon: 'x-circle',
    },
  ];

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
            Company Overview
          </h1>
          <p className="mt-1 text-sm text-base-content/60">
            Summary of pending and approved agents, and property listings by
            status.
          </p>
        </div>

        <VerificationStateBadge
          state={profile.verificationState}
          labelOverride={
            profile.verificationState === 'APPROVED'
              ? 'Approved Company'
              : undefined
          }
          size="md"
        />
      </div>

      {/* Top 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <AppBox
          bordered
          radius="xl"
          padding={5}
          className="flex flex-col justify-between border-base-content/10 shadow-xs"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm font-medium text-base-content/70">
              Pending Agents
            </span>
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-400">
              <Icon name="user-plus" size={18} />
            </span>
          </div>
          <p className="mt-4 text-3xl font-extrabold tracking-tight tabular-nums text-base-content">
            {pendingAgents.length}
          </p>
          <p className="mt-1 text-xs text-base-content/60">
            Awaiting your approval decision
          </p>
          <Link
            href="/company/agents?tab=PENDING"
            className="mt-4 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-primary no-underline hover:underline"
          >
            Review requests
            <Icon name="arrow-right" size={13} />
          </Link>
        </AppBox>

        <AppBox
          bordered
          radius="xl"
          padding={5}
          className="flex flex-col justify-between border-base-content/10 shadow-xs"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm font-medium text-base-content/70">
              Approved Agents
            </span>
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-green-600/12 text-green-700 [[data-theme=dark]_&]:text-green-400">
              <Icon name="user-check" size={18} />
            </span>
          </div>
          <p className="mt-4 text-3xl font-extrabold tracking-tight tabular-nums text-base-content">
            {approvedAgents.length}
          </p>
          <p className="mt-1 text-xs text-base-content/60">
            Active agents publishing under your company
          </p>
          <Link
            href="/company/agents?tab=APPROVED"
            className="mt-4 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-primary no-underline hover:underline"
          >
            View approved roster
            <Icon name="arrow-right" size={13} />
          </Link>
        </AppBox>

        <AppBox
          bordered
          radius="xl"
          padding={5}
          className="flex flex-col justify-between border-base-content/10 shadow-xs"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm font-medium text-base-content/70">
              Total Company Listings
            </span>
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Icon name="building" size={18} />
            </span>
          </div>
          <p className="mt-4 text-3xl font-extrabold tracking-tight tabular-nums text-base-content">
            {listings.length}
          </p>
          <p className="mt-1 text-xs text-base-content/60">
            {approvedCount} live to buyers on HomeBridge
          </p>
          <Link
            href="/company/listings"
            className="mt-4 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-primary no-underline hover:underline"
          >
            View all listings
            <Icon name="arrow-right" size={13} />
          </Link>
        </AppBox>
      </div>

      {/* Listings by status */}
      <AppBox
        bordered
        radius="xl"
        padding={5}
        className="border-base-content/10 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-base-content">
              Listings by status
            </h2>
            <p className="mt-0.5 text-xs text-base-content/60">
              Listings are visible to buyers only when both the listing and your
              company are Approved.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {listingStatusCards.map(({ label, count, href, tone, icon }) => (
            <Link
              key={label}
              href={href}
              className="group rounded-xl border border-base-content/10 bg-base-200/40 p-4 no-underline transition-colors hover:border-primary/40 hover:bg-base-200/80"
            >
              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${tone}`}
              >
                <Icon name={icon} size={12} />
                {label}
              </span>
              <p className="mt-3 text-2xl font-extrabold tabular-nums text-base-content group-hover:text-primary">
                {count}
              </p>
            </Link>
          ))}
        </div>
      </AppBox>

      {/* Actionable queue preview when pending agents exist */}
      {pendingAgents.length > 0 && (
        <AppBox
          bordered
          radius="xl"
          padding={5}
          className="border-amber-500/30 bg-amber-500/5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-400">
                <Icon name="users" size={19} />
              </span>
              <div>
                <h2 className="text-sm font-bold text-base-content">
                  {pendingAgents.length}{' '}
                  {pendingAgents.length === 1
                    ? 'agent request awaits'
                    : 'agent requests await'}{' '}
                  verification
                </h2>
                <p className="text-xs text-base-content/65">
                  Only agents verified by {profile.legalName} can create
                  listings or chat with buyers.
                </p>
              </div>
            </div>
            <Link
              href="/company/agents?tab=PENDING"
              className="btn btn-primary btn-sm gap-1.5 rounded-lg text-xs font-semibold no-underline shadow-none"
            >
              Review pending agents
              <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        </AppBox>
      )}
    </div>
  );
}
