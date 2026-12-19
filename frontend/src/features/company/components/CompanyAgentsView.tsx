'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import { decideAgentStatus } from '../api/actions';
import type { CompanyAgent, VerificationState } from '../types/company';
import { VerificationStateBadge } from './StatusBadges';

const TABS: { id: VerificationState; label: string }[] = [
  { id: 'PENDING', label: 'Pending' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
];

function formatDate(iso?: string) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Addis_Ababa',
  }).format(new Date(iso));
}

function parseTab(raw: string | null): VerificationState {
  if (raw === 'APPROVED' || raw === 'REJECTED' || raw === 'PENDING') return raw;
  return 'PENDING';
}

export function CompanyAgentsView({
  legalName,
  agents,
}: {
  legalName: string;
  agents: CompanyAgent[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = parseTab(searchParams.get('tab'));

  const profile = { legalName };
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<VerificationState>(initialTab);
  const [search, setSearch] = useState('');
  const [rejectTarget, setRejectTarget] = useState<CompanyAgent | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [deciding, setDeciding] = useState(false);

  const counts = useMemo(
    () => ({
      PENDING: agents.filter((a) => a.verificationState === 'PENDING').length,
      APPROVED: agents.filter((a) => a.verificationState === 'APPROVED').length,
      REJECTED: agents.filter((a) => a.verificationState === 'REJECTED').length,
    }),
    [agents],
  );

  const visibleAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agents.filter(
      (agent) =>
        agent.verificationState === activeTab &&
        (!q ||
          `${agent.fullName} ${agent.email} ${agent.phone}`
            .toLowerCase()
            .includes(q)),
    );
  }, [agents, activeTab, search]);

  function handleTabChange(nextTab: VerificationState) {
    setActiveTab(nextTab);
    router.replace(`/company/agents?tab=${nextTab}`, { scroll: false });
  }

  async function handleApprove(agent: CompanyAgent) {
    if (deciding) return;
    setDeciding(true);
    const result = await decideAgentStatus({
      agentId: agent.id,
      status: 'APPROVED',
    });
    setDeciding(false);
    if (result.ok) {
      showToast(
        `${agent.fullName} is now an Approved agent under ${profile.legalName}.`,
        'success',
      );
      router.refresh();
    } else {
      showToast(result.message, 'error');
    }
  }

  function openRejectModal(agent: CompanyAgent) {
    setRejectTarget(agent);
    setRejectReason('');
    setReasonError(undefined);
  }

  async function submitRejection() {
    if (!rejectTarget || deciding) return;
    const trimmed = rejectReason.trim();
    if (trimmed.length < 5) {
      setReasonError(
        'Enter a clear rejection reason (at least 5 characters).',
      );
      return;
    }

    setDeciding(true);
    const result = await decideAgentStatus({
      agentId: rejectTarget.id,
      status: 'REJECTED',
      reason: trimmed,
    });
    setDeciding(false);
    if (result.ok) {
      showToast(`${rejectTarget.fullName} has been rejected.`, 'info');
      setRejectTarget(null);
      setRejectReason('');
      setReasonError(undefined);
      router.refresh();
    } else {
      showToast(result.message, 'error');
    }
  }

  return (
    <div className="grid gap-6">
      {/* Page Header */}
      <div>
        <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
          Agents
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Review agents who selected {profile.legalName} during registration.
          Approved agents cannot be revoked.
        </p>
      </div>

      {/* Tabs + Search bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Agent verification groups"
          className="inline-flex rounded-xl border border-base-content/10 bg-base-100 p-1 shadow-xs"
        >
          {TABS.map(({ id, label }) => {
            const selected = activeTab === id;
            const count = counts[id];
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleTabChange(id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${selected
                  ? 'bg-primary/10 text-primary'
                  : 'text-base-content/65 hover:bg-base-200 hover:text-base-content'
                  }`}
              >
                <span>{label}</span>
                <span
                  className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${id === 'PENDING' && count > 0
                    ? 'bg-amber-500/20 text-amber-700 [[data-theme=dark]_&]:text-amber-400'
                    : selected
                      ? 'bg-primary/20 text-primary'
                      : 'bg-base-content/10 text-base-content/60'
                    }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Icon
            name="search"
            size={15}
            className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-base-content/45"
          />
          <AppInput
            type="search"
            size="sm"
            radius="full"
            block
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search agents..."
            aria-label="Search agents"
            className="!pl-9"
          />
        </div>
      </div>

      {/* Agent Cards Grid */}
      {visibleAgents.length === 0 ? (
        <AppBox
          bordered
          radius="xl"
          padding={0}
          className="border-dashed border-base-content/15"
        >
          <AppEmptyState
            icon={
              activeTab === 'APPROVED' ? (
                <Icon name="user-check" size={22} />
              ) : (
                <Icon name="users" size={22} />
              )
            }
            title={
              search
                ? 'No matching agents'
                : `No ${activeTab.toLowerCase()} agents`
            }
            description={
              search
                ? 'Try clearing your search query or switching tabs.'
                : activeTab === 'PENDING'
                  ? 'New agent registration requests for your company will appear here.'
                  : activeTab === 'APPROVED'
                    ? 'Approve pending agents to let them create property listings and chat with buyers.'
                    : 'Rejected agent requests and their recorded reasons appear here.'
            }
          />
        </AppBox>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleAgents.map((agent) => (
            <AppBox
              key={agent.id}
              bordered
              radius="xl"
              padding={5}
              className="flex flex-col justify-between gap-4 border-base-content/10 shadow-xs transition-colors hover:border-primary/35"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-bold text-base-content">
                      {agent.fullName}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-base-content/60">
                      <Icon name="mail" size={12} className="shrink-0" />
                      {agent.email}
                    </p>
                  </div>
                  <VerificationStateBadge state={agent.verificationState} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-base-content/75">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Icon name="phone" size={13} className="text-base-content/50" />
                    {agent.phone}
                  </span>
                  {agent.verificationState === 'APPROVED' && (
                    <span className="flex items-center gap-1.5 text-base-content/60">
                      <Icon name="building" size={13} className="text-base-content/45" />
                      {agent.listingsCount}{' '}
                      {agent.listingsCount === 1 ? 'listing' : 'listings'}
                    </span>
                  )}
                </div>
              </div>

              {/* State-specific footer */}
              {agent.verificationState === 'PENDING' && (
                <div className="grid grid-cols-2 gap-3 border-t border-base-content/10 pt-4">
                  <button
                    type="button"
                    onClick={() => openRejectModal(agent)}
                    className="btn btn-sm h-10 gap-1.5 rounded-lg border border-error/45 bg-transparent text-xs font-semibold text-error shadow-none hover:border-error hover:bg-error/10"
                  >
                    <Icon name="close" size={15} strokeWidth={2.3} />
                    Reject
                  </button>
                  <AppButton
                    variant="primary"
                    size="sm"
                    className="h-10 gap-1.5 rounded-lg text-xs font-semibold shadow-none"
                    onClick={() => handleApprove(agent)}
                  >
                    <Icon name="check" size={15} strokeWidth={2.3} />
                    Approve
                  </AppButton>
                </div>
              )}

              {agent.verificationState === 'APPROVED' && (
                <div className="flex items-center justify-between border-t border-base-content/10 pt-3 text-xs text-base-content/55">
                  <span>Approved on {formatDate(agent.decidedAt)}</span>
                  <span className="font-medium text-success">
                    Active representative
                  </span>
                </div>
              )}

              {agent.verificationState === 'REJECTED' && (
                <div className="grid gap-1.5 border-t border-base-content/10 pt-3">
                  {agent.decisionReason && (
                    <div className="rounded-lg border border-error/20 bg-error/8 px-3 py-2 text-xs text-error">
                      <span className="font-semibold">Reason: </span>
                      {agent.decisionReason}
                    </div>
                  )}
                  <p className="text-[11px] text-base-content/50">
                    Rejected on {formatDate(agent.decidedAt)}
                  </p>
                </div>
              )}
            </AppBox>
          ))}
        </div>
      )}

      {/* FR-009 Mandatory Rejection Reason Modal */}
      <AppModal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject agent request?"
        subtitle={
          rejectTarget
            ? `${rejectTarget.fullName} (${rejectTarget.email})`
            : undefined
        }
        size="md"
        actions={
          <>
            <AppButton
              variant="secondary"
              size="sm"
              onClick={() => setRejectTarget(null)}
            >
              Cancel
            </AppButton>
            <button
              type="button"
              onClick={submitRejection}
              className="btn btn-error btn-sm rounded-lg text-white"
            >
              Confirm rejection
            </button>
          </>
        }
      >
        <div className="grid gap-3">
          <p className="text-xs leading-relaxed text-base-content/70">
            Provide a reason for rejecting this agent. This decision is logged
            in the audit trail and shown to the applicant.
          </p>
          <div className="grid gap-1.5">
            <label
              htmlFor="agent-rejection-reason"
              className="text-sm font-medium text-base-content"
            >
              Rejection reason <span className="text-error">*</span>
            </label>
            <textarea
              id="agent-rejection-reason"
              rows={3}
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value);
                if (reasonError) setReasonError(undefined);
              }}
              placeholder="e.g. Not currently registered on our company sales roster."
              aria-invalid={Boolean(reasonError) || undefined}
              className={`textarea textarea-bordered w-full rounded-lg bg-base-100 text-sm focus:outline-none ${reasonError
                ? 'border-error focus:border-error'
                : 'border-base-content/20 focus:border-primary'
                }`}
            />
            {reasonError && (
              <p className="text-xs text-error">{reasonError}</p>
            )}
          </div>
        </div>
      </AppModal>
    </div>
  );
}
