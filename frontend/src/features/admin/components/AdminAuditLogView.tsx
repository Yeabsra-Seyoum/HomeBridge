'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppTable, type AppTableColumn } from '@/components/Blocks/AppTable';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { AppSelect } from '@/components/Blocks/Selector';
import { Icon } from '@/components/ui/Icon';
import { useApiClient } from '@/providers/AuthProvider';
import { listAuditLogs } from '../api/admin';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type { AuditLogEntry } from '../types/admin';
import { formatAdminDateTime, isUuid } from '../utils/formatters';
import { AdminAlertBanner } from './AdminAlertBanner';
import { AuditActionBadge, RoleBadge } from './AdminStatusBadges';

const ENTITY_TYPE_OPTIONS = [
  { value: '', label: 'All entities' },
  { value: 'Company', label: 'Company' },
  { value: 'Listing', label: 'Listing' },
  { value: 'User', label: 'User' },
  { value: 'Agent', label: 'Agent' },
  { value: 'Contract', label: 'Contract' },
  { value: 'Payment', label: 'Payment' },
];

const COMMON_ACTIONS = [
  'COMPANY_APPROVED',
  'COMPANY_REJECTED',
  'COMPANY_VERIFICATION_REVOKED',
  'LISTING_APPROVED',
  'LISTING_REJECTED',
  'LISTING_SUBMITTED',
  'LISTING_RESUBMITTED',
  'LISTING_ARCHIVED',
  'USER_DEACTIVATED',
];

export function AdminAuditLogView() {
  const api = useApiClient();

  const [entityType, setEntityType] = useState('');
  const [actionInput, setActionInput] = useState('');
  const [entityIdInput, setEntityIdInput] = useState('');
  const [actorIdInput, setActorIdInput] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const debouncedAction = useDebouncedValue(actionInput, 300);
  const debouncedEntityId = useDebouncedValue(entityIdInput, 300);
  const debouncedActorId = useDebouncedValue(actorIdInput, 300);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [reloadKey, setReloadKey] = useState(0);

  const [listState, setListState] = useState<{
    settledKey: string | null;
    logs: AuditLogEntry[];
    total: number;
    error: string | null;
  }>({
    settledKey: null,
    logs: [],
    total: 0,
    error: null,
  });

  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(
    null,
  );

  const entityIdTrimmed = debouncedEntityId.trim();
  const actorIdTrimmed = debouncedActorId.trim();

  const entityIdError =
    entityIdTrimmed && !isUuid(entityIdTrimmed)
      ? 'Enter a valid UUID to filter by entity ID.'
      : null;
  const actorIdError =
    actorIdTrimmed && !isUuid(actorIdTrimmed)
      ? 'Enter a valid UUID to filter by actor ID.'
      : null;
  const dateRangeError =
    fromDate && toDate && fromDate > toDate
      ? 'From date must be on or before To date.'
      : null;

  const hasValidationError = Boolean(
    entityIdError || actorIdError || dateRangeError,
  );

  const hasActiveFilters = Boolean(
    entityType ||
      actionInput.trim() ||
      entityIdInput.trim() ||
      actorIdInput.trim() ||
      fromDate ||
      toDate,
  );

  const queryKey = `${page}:${rowsPerPage}:${entityType}:${entityIdTrimmed}:${actorIdTrimmed}:${debouncedAction.trim()}:${fromDate}:${toDate}:${reloadKey}`;

  const refreshData = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  function resetFilters() {
    setEntityType('');
    setActionInput('');
    setEntityIdInput('');
    setActorIdInput('');
    setFromDate('');
    setToDate('');
    setPage(0);
  }

  useEffect(() => {
    if (hasValidationError) return;

    const controller = new AbortController();

    void listAuditLogs(
      api,
      {
        page: page + 1,
        limit: rowsPerPage,
        entityType: entityType || undefined,
        entityId: entityIdTrimmed || undefined,
        actorId: actorIdTrimmed || undefined,
        action: debouncedAction.trim() || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        if (!res.success) {
          setListState({
            settledKey: queryKey,
            logs: [],
            total: 0,
            error: res.error.message,
          });
          return;
        }
        setListState({
          settledKey: queryKey,
          logs: res.data.items,
          total: res.data.total,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setListState({
          settledKey: queryKey,
          logs: [],
          total: 0,
          error: 'Failed to load audit logs.',
        });
      });

    return () => controller.abort();
  }, [
    api,
    page,
    rowsPerPage,
    entityType,
    entityIdTrimmed,
    actorIdTrimmed,
    debouncedAction,
    fromDate,
    toDate,
    hasValidationError,
    queryKey,
  ]);

  const loading = !hasValidationError && listState.settledKey !== queryKey;
  const { logs, total, error: listError } = listState;

  const columns: AppTableColumn<AuditLogEntry>[] = [
    {
      key: 'occurredAt',
      title: 'Timestamp',
      render: (row) => (
        <span className="whitespace-nowrap text-xs font-medium text-base-content/80 tabular-nums">
          {formatAdminDateTime(row.occurredAt)}
        </span>
      ),
    },
    {
      key: 'actor',
      title: 'Actor',
      render: (row) =>
        row.actor ? (
          <div className="min-w-[175px]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-base-content">
                {row.actor.fullName}
              </span>
              <RoleBadge role={row.actor.role} />
            </div>
            <p className="mt-0.5 text-[11px] text-base-content/55">
              {row.actor.email}
            </p>
          </div>
        ) : (
          <span className="text-xs text-base-content/55">System</span>
        ),
    },
    {
      key: 'action',
      title: 'Action',
      render: (row) => <AuditActionBadge action={row.action} />,
    },
    {
      key: 'entity',
      title: 'Entity',
      render: (row) => (
        <div className="min-w-[150px] text-xs">
          <p className="font-semibold text-base-content">{row.entityType}</p>
          <p className="mt-0.5 font-mono text-[11px] text-base-content/55">
            {row.entityId.length > 14
              ? `${row.entityId.slice(0, 8)}…${row.entityId.slice(-4)}`
              : row.entityId}
          </p>
        </div>
      ),
    },
    {
      key: 'details',
      title: 'Transition / Reason',
      render: (row) => (
        <div className="max-w-[260px] text-xs">
          {(row.previousStatus || row.newStatus) && (
            <p className="font-medium text-base-content/75">
              {row.previousStatus ?? '—'} → {row.newStatus ?? '—'}
            </p>
          )}
          {row.reason ? (
            <p className="mt-0.5 truncate text-base-content/60">{row.reason}</p>
          ) : row.metadata ? (
            <p className="mt-0.5 truncate text-base-content/50">
              Metadata attached
            </p>
          ) : (
            <p className="mt-0.5 text-base-content/40">—</p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      title: 'Inspect',
      className: 'text-right',
      render: (row) => (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedEntry(row);
            }}
            aria-label={`Inspect audit entry ${row.id}`}
            className="btn btn-xs btn-ghost gap-1 rounded-lg border border-base-content/15 text-xs font-medium text-base-content/80 hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          >
            <Icon name="eye" size={13} />
            Details
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
            Audit Logs
          </h1>
          <p className="mt-1 text-sm text-base-content/60">
            Immutable, newest-first trail of administrative decisions, listing
            moderation, and account changes.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg border border-base-content/10 bg-base-200/60 px-3 py-1.5 text-xs font-medium text-base-content/65">
          <Icon name="lock" size={13} />
          Read-only trail
        </span>
      </div>

      {/* Filter Panel */}
      <AppBox
        bordered
        radius="xl"
        padding={4}
        className="border-base-content/10 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AppSelect
            label="Entity type"
            size="sm"
            block
            value={entityType}
            onChange={(event) => {
              setEntityType(event.target.value);
              setPage(0);
            }}
            options={ENTITY_TYPE_OPTIONS}
          />

          <div>
            <AppInput
              label="Action"
              size="sm"
              block
              list="audit-action-suggestions"
              value={actionInput}
              onChange={(event) => {
                setActionInput(event.target.value);
                setPage(0);
              }}
              placeholder="e.g. LISTING_APPROVED"
            />
            <datalist id="audit-action-suggestions">
              {COMMON_ACTIONS.map((act) => (
                <option key={act} value={act} />
              ))}
            </datalist>
          </div>

          <AppInput
            label="Entity ID (UUID)"
            size="sm"
            block
            value={entityIdInput}
            error={Boolean(entityIdError)}
            errorMessage={entityIdError ?? undefined}
            onChange={(event) => {
              setEntityIdInput(event.target.value);
              setPage(0);
            }}
            placeholder="Filter by record UUID..."
          />

          <AppInput
            label="Actor ID (UUID)"
            size="sm"
            block
            value={actorIdInput}
            error={Boolean(actorIdError)}
            errorMessage={actorIdError ?? undefined}
            onChange={(event) => {
              setActorIdInput(event.target.value);
              setPage(0);
            }}
            placeholder="Filter by actor UUID..."
          />

          <AppInput
            label="From date"
            type="date"
            size="sm"
            block
            value={fromDate}
            error={Boolean(dateRangeError)}
            onChange={(event) => {
              setFromDate(event.target.value);
              setPage(0);
            }}
          />

          <AppInput
            label="To date"
            type="date"
            size="sm"
            block
            value={toDate}
            error={Boolean(dateRangeError)}
            errorMessage={dateRangeError ?? undefined}
            onChange={(event) => {
              setToDate(event.target.value);
              setPage(0);
            }}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-base-content/10 pt-3">
          <p className="text-xs text-base-content/55">
            {total} matching {total === 1 ? 'entry' : 'entries'}
          </p>
          <AppButton
            variant="secondary"
            size="sm"
            disabled={!hasActiveFilters}
            onClick={resetFilters}
          >
            Reset Filters
          </AppButton>
        </div>
      </AppBox>

      {listError && (
        <AdminAlertBanner
          title="Could not load audit logs"
          message={listError}
          onRetry={refreshData}
        />
      )}

      {/* Audit Log Table */}
      <AppTable
        columns={columns}
        data={logs}
        rowKey="id"
        loading={loading}
        loadingRowCount={5}
        ariaLabel="Platform audit log"
        onRowClick={(row) => setSelectedEntry(row)}
        emptyIcon={<Icon name="scroll-text" size={24} />}
        emptyMessage={
          hasActiveFilters
            ? 'No audit entries match these filters'
            : 'No audit events recorded yet'
        }
        emptyDescription={
          hasActiveFilters
            ? 'Try resetting filters or widening your date range.'
            : 'Administrative moderation actions will appear here automatically.'
        }
        pagination={{
          page,
          rowsPerPage,
          total,
          onPageChange: setPage,
          onRowsPerPageChange: (next) => {
            setRowsPerPage(next);
            setPage(0);
          },
        }}
        showPagination={total > 0}
      />

      {/* Entry Metadata / Reason Details Modal */}
      <AppModal
        open={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
        title="Audit Log Entry"
        subtitle={
          selectedEntry
            ? formatAdminDateTime(selectedEntry.occurredAt)
            : undefined
        }
        size="md"
        actions={
          <AppButton
            variant="secondary"
            size="sm"
            onClick={() => setSelectedEntry(null)}
          >
            Close
          </AppButton>
        }
      >
        {selectedEntry && (
          <div className="grid gap-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-base-content/10 bg-base-200/40 px-4 py-3">
              <AuditActionBadge action={selectedEntry.action} size="md" />
              {(selectedEntry.previousStatus || selectedEntry.newStatus) && (
                <span className="font-semibold text-base-content">
                  {selectedEntry.previousStatus ?? '—'} →{' '}
                  {selectedEntry.newStatus ?? '—'}
                </span>
              )}
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-base-content/10 p-3">
                <dt className="text-base-content/55">Entity</dt>
                <dd className="mt-1 font-semibold text-base-content">
                  {selectedEntry.entityType}
                </dd>
                <dd className="mt-0.5 break-all font-mono text-[11px] text-base-content/65">
                  {selectedEntry.entityId}
                </dd>
              </div>

              <div className="rounded-xl border border-base-content/10 p-3">
                <dt className="text-base-content/55">Actor</dt>
                {selectedEntry.actor ? (
                  <>
                    <dd className="mt-1 flex items-center gap-2 font-semibold text-base-content">
                      <span>{selectedEntry.actor.fullName}</span>
                      <RoleBadge role={selectedEntry.actor.role} />
                    </dd>
                    <dd className="mt-0.5 text-base-content/65">
                      {selectedEntry.actor.email}
                    </dd>
                    <dd className="mt-0.5 break-all font-mono text-[11px] text-base-content/50">
                      {selectedEntry.actor.id}
                    </dd>
                  </>
                ) : (
                  <dd className="mt-1 font-semibold text-base-content">
                    System
                  </dd>
                )}
              </div>
            </dl>

            <div className="rounded-xl border border-base-content/10 p-3">
              <p className="font-semibold text-base-content">Reason</p>
              <p className="mt-1 leading-relaxed text-base-content/75">
                {selectedEntry.reason || 'No reason recorded.'}
              </p>
            </div>

            {selectedEntry.metadata &&
              Object.keys(selectedEntry.metadata).length > 0 && (
                <div className="grid gap-1.5">
                  <p className="font-semibold text-base-content">Metadata</p>
                  <pre className="max-h-56 overflow-auto rounded-xl border border-base-content/10 bg-base-200/70 p-3 font-mono text-[11px] leading-relaxed text-base-content">
                    {JSON.stringify(selectedEntry.metadata, null, 2)}
                  </pre>
                </div>
              )}
          </div>
        )}
      </AppModal>
    </div>
  );
}
