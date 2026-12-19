'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { Skeleton } from '@/components/Blocks/Skeleton';
import { Icon, type IconName } from '@/components/ui/Icon';
import { formatMoney } from '@/lib/format';
import { useApiClient } from '@/providers/AuthProvider';
import { getAdminMetrics } from '../api/admin-client';
import type { AdminMetrics } from '../types/admin';
import { formatAdminDateTime, formatEnumLabel } from '../utils/formatters';
import { AdminAlertBanner } from './AdminAlertBanner';

function OverviewSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Loading metrics">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid gap-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <AppBox
            key={index}
            bordered
            radius="xl"
            padding={5}
            className="border-base-content/10"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="size-9 rounded-lg" />
            </div>
            <Skeleton className="mt-4 h-9 w-20" />
            <Skeleton className="mt-3 h-3 w-full" />
            <Skeleton className="mt-2 h-3 w-3/4" />
          </AppBox>
        ))}
      </div>
    </div>
  );
}

function BreakdownPill({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: number;
  tone?: 'neutral' | 'amber' | 'green' | 'red' | 'blue';
}) {
  const toneClass: Record<typeof tone, string> = {
    neutral: 'bg-base-200/80 text-base-content/75',
    amber:
      'bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-400',
    green:
      'bg-green-600/12 text-green-700 [[data-theme=dark]_&]:text-green-400',
    red: 'bg-red-600/12 text-red-700 [[data-theme=dark]_&]:text-red-400',
    blue: 'bg-brand-500/12 text-brand-700 [[data-theme=dark]_&]:text-blue-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium ${toneClass[tone]}`}
    >
      <span>{label}</span>
      <strong className="font-bold tabular-nums">{value}</strong>
    </span>
  );
}

export function AdminOverviewView() {
  const api = useApiClient();
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<{
    settledKey: number;
    metrics: AdminMetrics | null;
    error: string | null;
  }>({
    settledKey: -1,
    metrics: null,
    error: null,
  });

  const refresh = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void getAdminMetrics(api, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (!res.success) {
          setState((prev) => ({
            settledKey: reloadKey,
            metrics: prev.metrics,
            error: res.error.message,
          }));
          return;
        }
        setState({
          settledKey: reloadKey,
          metrics: res.data,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setState((prev) => ({
          settledKey: reloadKey,
          metrics: prev.metrics,
          error: 'Could not load platform metrics.',
        }));
      });

    return () => controller.abort();
  }, [api, reloadKey]);

  const loading = state.settledKey !== reloadKey;
  const { metrics, error } = state;

  if (loading && !metrics) {
    return <OverviewSkeleton />;
  }

  if (error && !metrics) {
    return (
      <div className="grid gap-6">
        <div>
          <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-base-content/60">
            Platform governance metrics, verification queues, and marketplace
            health.
          </p>
        </div>
        <AdminAlertBanner
          title="Unable to load metrics"
          message={error}
          onRetry={refresh}
        />
      </div>
    );
  }

  if (!metrics) return null;

  const pendingCompanies = metrics.companies.byVerificationState.PENDING ?? 0;
  const approvedCompanies = metrics.companies.byVerificationState.APPROVED ?? 0;
  const rejectedCompanies = metrics.companies.byVerificationState.REJECTED ?? 0;

  const pendingAgents = metrics.agents.byVerificationState.PENDING ?? 0;
  const approvedAgents = metrics.agents.byVerificationState.APPROVED ?? 0;
  const rejectedAgents = metrics.agents.byVerificationState.REJECTED ?? 0;

  const pendingListings = metrics.listings.byState.PENDING_REVIEW ?? 0;
  const approvedListings = metrics.listings.byState.APPROVED ?? 0;
  const draftListings = metrics.listings.byState.DRAFT ?? 0;
  const rejectedListings = metrics.listings.byState.REJECTED ?? 0;

  const contractEntries = Object.entries(metrics.contracts.byState ?? {});

  const settledCurrencies = Object.entries(
    metrics.transactions?.settledVolume ?? {},
  ).filter(([, amount]) => amount > 0);
  const transactionStatuses = Object.entries(
    metrics.transactions?.byStatus ?? {},
  ).filter(([, bucket]) => bucket.count > 0);
  const hasTransactions =
    Boolean(metrics.transactions) &&
    ((metrics.transactions?.total ?? 0) > 0 ||
      settledCurrencies.length > 0 ||
      transactionStatuses.length > 0);

  const kpiCards: {
    id: string;
    title: string;
    total: number;
    subtitle: string;
    icon: IconName;
    iconTone: string;
    href?: string;
    linkLabel?: string;
    pills: {
      label: string;
      value: number;
      tone?: 'neutral' | 'amber' | 'green' | 'red' | 'blue';
    }[];
  }[] = [
    {
      id: 'users',
      title: 'Platform Users',
      total: metrics.users.total,
      subtitle: `${metrics.users.newLast30Days} joined in last 30d · ${metrics.users.deactivated} deactivated`,
      icon: 'users',
      iconTone: 'bg-brand-500/12 text-brand-700 [[data-theme=dark]_&]:text-blue-400',
      href: '/admin/users',
      linkLabel: 'Manage users',
      pills: [
        { label: 'Buyers', value: metrics.users.byRole.BUYER ?? 0, tone: 'blue' },
        { label: 'Agents', value: metrics.users.byRole.AGENT ?? 0, tone: 'amber' },
        {
          label: 'Companies',
          value: metrics.users.byRole.COMPANY ?? 0,
          tone: 'green',
        },
        { label: 'Admins', value: metrics.users.byRole.ADMIN ?? 0 },
      ],
    },
    {
      id: 'companies',
      title: 'Real Estate Companies',
      total: metrics.companies.total,
      subtitle:
        pendingCompanies > 0
          ? `${pendingCompanies} awaiting verification decision`
          : 'No companies awaiting verification',
      icon: 'building',
      iconTone:
        pendingCompanies > 0
          ? 'bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-400'
          : 'bg-green-600/12 text-green-700 [[data-theme=dark]_&]:text-green-400',
      href: '/admin/companies?state=PENDING',
      linkLabel:
        pendingCompanies > 0
          ? `Review ${pendingCompanies} pending`
          : 'View companies',
      pills: [
        { label: 'Pending', value: pendingCompanies, tone: 'amber' },
        { label: 'Approved', value: approvedCompanies, tone: 'green' },
        { label: 'Rejected', value: rejectedCompanies, tone: 'red' },
      ],
    },
    {
      id: 'agents',
      title: 'Registered Agents',
      total: metrics.agents.total,
      subtitle: 'Verified by their affiliated real estate companies',
      icon: 'user-check',
      iconTone: 'bg-green-600/12 text-green-700 [[data-theme=dark]_&]:text-green-400',
      pills: [
        { label: 'Pending', value: pendingAgents, tone: 'amber' },
        { label: 'Approved', value: approvedAgents, tone: 'green' },
        { label: 'Rejected', value: rejectedAgents, tone: 'red' },
      ],
    },
    {
      id: 'listings',
      title: 'Property Listings',
      total: metrics.listings.total,
      subtitle: `${approvedListings} live · ${metrics.listings.archived} archived`,
      icon: 'clipboard-list',
      iconTone:
        pendingListings > 0
          ? 'bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-400'
          : 'bg-primary/10 text-primary',
      href: '/admin/listings?state=PENDING_REVIEW',
      linkLabel:
        pendingListings > 0
          ? `Moderate ${pendingListings} pending`
          : 'Open listing queue',
      pills: [
        { label: 'Pending Review', value: pendingListings, tone: 'amber' },
        { label: 'Approved', value: approvedListings, tone: 'green' },
        { label: 'Draft', value: draftListings },
        { label: 'Rejected', value: rejectedListings, tone: 'red' },
      ],
    },
    {
      id: 'contracts',
      title: 'Preliminary Agreements',
      total: metrics.contracts.total,
      subtitle: 'Buyer & agent reservation or purchase agreements',
      icon: 'file-text',
      iconTone: 'bg-primary/10 text-primary',
      pills: contractEntries.map(([state, count]) => ({
        label: formatEnumLabel(state),
        value: count,
        tone:
          state === 'SIGNED'
            ? 'green'
            : state === 'AWAITING_SIGNATURES'
              ? 'amber'
              : state === 'CANCELLED'
                ? 'red'
                : 'neutral',
      })),
    },
  ];

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-base-content/60">
            Platform governance metrics, verification queues, and marketplace
            health.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-base-content/55">
            Updated {formatAdminDateTime(metrics.generatedAt)}
          </span>
          <AppButton
            variant="secondary"
            size="sm"
            loading={loading}
            onClick={refresh}
          >
            Refresh
          </AppButton>
        </div>
      </div>

      {error && (
        <AdminAlertBanner
          title="Could not refresh metrics"
          message={error}
          onRetry={refresh}
        />
      )}

      {/* Quick-action banners for pending queues */}
      {(pendingCompanies > 0 || pendingListings > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {pendingCompanies > 0 && (
            <AppBox
              bordered
              radius="xl"
              padding={5}
              className="border-amber-500/30 bg-amber-500/5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-400">
                    <Icon name="building" size={19} />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-base-content">
                      {pendingCompanies}{' '}
                      {pendingCompanies === 1
                        ? 'company awaits'
                        : 'companies await'}{' '}
                      verification
                    </h2>
                    <p className="text-xs text-base-content/65">
                      Review business registration details and proof documents.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/companies?state=PENDING"
                  className="btn btn-primary btn-sm gap-1.5 rounded-lg text-xs font-semibold no-underline shadow-none"
                >
                  Review Companies
                  <Icon name="arrow-right" size={14} />
                </Link>
              </div>
            </AppBox>
          )}

          {pendingListings > 0 && (
            <AppBox
              bordered
              radius="xl"
              padding={5}
              className="border-primary/25 bg-primary/5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                    <Icon name="clipboard-list" size={19} />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-base-content">
                      {pendingListings}{' '}
                      {pendingListings === 1
                        ? 'listing awaits'
                        : 'listings await'}{' '}
                      moderation
                    </h2>
                    <p className="text-xs text-base-content/65">
                      Inspect photos, pricing, and agent verification before
                      publishing.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/listings?state=PENDING_REVIEW"
                  className="btn btn-primary btn-sm gap-1.5 rounded-lg text-xs font-semibold no-underline shadow-none"
                >
                  Review Listings
                  <Icon name="arrow-right" size={14} />
                </Link>
              </div>
            </AppBox>
          )}
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpiCards.map((card) => (
          <AppBox
            key={card.id}
            bordered
            radius="xl"
            padding={5}
            className="flex flex-col justify-between border-base-content/10 shadow-xs"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-medium text-base-content/70">
                  {card.title}
                </span>
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-lg ${card.iconTone}`}
                >
                  <Icon name={card.icon} size={18} />
                </span>
              </div>

              <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums text-base-content">
                {card.total.toLocaleString('en-US')}
              </p>
              <p className="mt-1 text-xs text-base-content/60">
                {card.subtitle}
              </p>

              {card.pills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {card.pills.map((pill) => (
                    <BreakdownPill
                      key={pill.label}
                      label={pill.label}
                      value={pill.value}
                      tone={pill.tone}
                    />
                  ))}
                </div>
              )}
            </div>

            {card.href && card.linkLabel && (
              <Link
                href={card.href}
                className="mt-4 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-primary no-underline hover:underline"
              >
                {card.linkLabel}
                <Icon name="arrow-right" size={13} />
              </Link>
            )}
          </AppBox>
        ))}

        {/* Quick Navigation Card */}
        <AppBox
          bordered
          radius="xl"
          padding={5}
          className="flex flex-col justify-between border-base-content/10 bg-base-200/35 shadow-xs"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-medium text-base-content/70">
                Governance Shortcuts
              </span>
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-base-content/8 text-base-content/70">
                <Icon name="shield" size={18} />
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-base-content/60">
              Jump directly to moderation queues, user accounts, or the
              immutable platform audit trail.
            </p>
          </div>

          <div className="mt-4 grid gap-2">
            <Link
              href="/admin/companies?state=PENDING"
              className="flex items-center justify-between rounded-lg border border-base-content/10 bg-base-100 px-3 py-2 text-xs font-semibold text-base-content no-underline transition-colors hover:border-primary/40 hover:text-primary"
            >
              <span>Company Verification Queue</span>
              <span className="tabular-nums text-amber-600 dark:text-amber-400">
                {pendingCompanies} pending
              </span>
            </Link>
            <Link
              href="/admin/listings?state=PENDING_REVIEW"
              className="flex items-center justify-between rounded-lg border border-base-content/10 bg-base-100 px-3 py-2 text-xs font-semibold text-base-content no-underline transition-colors hover:border-primary/40 hover:text-primary"
            >
              <span>Listing Moderation Queue</span>
              <span className="tabular-nums text-amber-600 dark:text-amber-400">
                {pendingListings} pending
              </span>
            </Link>
            <Link
              href="/admin/audit-log"
              className="flex items-center justify-between rounded-lg border border-base-content/10 bg-base-100 px-3 py-2 text-xs font-semibold text-base-content no-underline transition-colors hover:border-primary/40 hover:text-primary"
            >
              <span>View Audit Trail</span>
              <Icon name="arrow-right" size={13} />
            </Link>
          </div>
        </AppBox>
      </div>

      {/* Transactions & Settlement Volume (shown when non-zero) */}
      {hasTransactions && metrics.transactions && (
        <AppBox
          bordered
          radius="xl"
          padding={5}
          className="border-base-content/10 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-base-content">
                Transactions &amp; Payment Volume
              </h2>
              <p className="mt-0.5 text-xs text-base-content/60">
                Aggregated across {metrics.transactions.total} recorded
                transaction{metrics.transactions.total === 1 ? '' : 's'}.
              </p>
            </div>

            {settledCurrencies.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {settledCurrencies.map(([currency, amount]) => (
                  <div
                    key={currency}
                    className="rounded-lg border border-green-600/20 bg-green-600/8 px-3 py-1.5 text-right"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-green-700 [[data-theme=dark]_&]:text-green-400">
                      Settled ({currency})
                    </p>
                    <p className="text-sm font-extrabold tabular-nums text-base-content">
                      {formatMoney(amount, currency)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {transactionStatuses.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {transactionStatuses.map(([status, bucket]) => {
                const currencySummaries = Object.entries(
                  bucket.amountByCurrency,
                )
                  .filter(([, amt]) => amt > 0)
                  .map(([curr, amt]) => formatMoney(amt, curr));

                return (
                  <div
                    key={status}
                    className="rounded-xl border border-base-content/10 bg-base-200/40 p-3.5"
                  >
                    <p className="text-xs font-semibold text-base-content/65">
                      {formatEnumLabel(status)}
                    </p>
                    <p className="mt-1.5 text-xl font-extrabold tabular-nums text-base-content">
                      {bucket.count}
                    </p>
                    {currencySummaries.length > 0 && (
                      <p className="mt-1 text-[11px] tabular-nums text-base-content/55">
                        {currencySummaries.join(' · ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </AppBox>
      )}
    </div>
  );
}
