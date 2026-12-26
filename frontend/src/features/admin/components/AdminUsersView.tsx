'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AppTable,
  type AppTableColumn,
  type AppTableSortConfig,
} from '@/components/Blocks/AppTable';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { AppSelect } from '@/components/Blocks/Selector';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useApiClient } from '@/providers/AuthProvider';
import { deactivateUser, listAdminUsers } from '../api/admin-client';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type {
  AdminUser,
  UserRoleFilter,
  UserSortField,
} from '../types/admin';
import { formatAdminDate } from '../utils/formatters';
import { AdminAlertBanner } from './AdminAlertBanner';
import { RoleBadge, UserStatusBadge } from './AdminStatusBadges';

const ROLE_OPTIONS: { value: UserRoleFilter; label: string }[] = [
  { value: 'ALL', label: 'All roles' },
  { value: 'BUYER', label: 'Buyers' },
  { value: 'AGENT', label: 'Agents' },
  { value: 'COMPANY', label: 'Companies' },
  { value: 'ADMIN', label: 'Admins' },
];

const SORT_OPTIONS: { value: `${UserSortField}:${'ASC' | 'DESC'}`; label: string }[] = [
  { value: 'createdAt:DESC', label: 'Newest first' },
  { value: 'createdAt:ASC', label: 'Oldest first' },
  { value: 'fullName:ASC', label: 'Name (A–Z)' },
  { value: 'fullName:DESC', label: 'Name (Z–A)' },
  { value: 'email:ASC', label: 'Email (A–Z)' },
  { value: 'updatedAt:DESC', label: 'Recently updated' },
];

const SORTABLE_FIELDS = new Set<string>([
  'createdAt',
  'updatedAt',
  'fullName',
  'email',
]);

export function AdminUsersView() {
  const api = useApiClient();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const [sortConfig, setSortConfig] = useState<AppTableSortConfig>({
    key: 'createdAt',
    direction: 'desc',
  });

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [reloadKey, setReloadKey] = useState(0);

  const queryKey = `${page}:${rowsPerPage}:${roleFilter}:${debouncedSearch}:${sortConfig.key}:${sortConfig.direction}:${reloadKey}`;
  const [listState, setListState] = useState<{
    settledKey: string | null;
    users: AdminUser[];
    total: number;
    error: string | null;
  }>({
    settledKey: null,
    users: [],
    total: 0,
    error: null,
  });

  const [deactivateTarget, setDeactivateTarget] = useState<AdminUser | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const refreshData = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const sortBy: UserSortField = SORTABLE_FIELDS.has(sortConfig.key)
      ? (sortConfig.key as UserSortField)
      : 'createdAt';
    const sortOrder = sortConfig.direction === 'asc' ? 'ASC' : 'DESC';

    void listAdminUsers(
      api,
      {
        page: page + 1,
        limit: rowsPerPage,
        role: roleFilter,
        search: debouncedSearch,
        sortBy,
        sortOrder,
      },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        if (!res.success) {
          setListState({
            settledKey: queryKey,
            users: [],
            total: 0,
            error: res.error.message,
          });
          return;
        }
        setListState({
          settledKey: queryKey,
          users: res.data.items,
          total: res.data.total,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setListState({
          settledKey: queryKey,
          users: [],
          total: 0,
          error: 'Failed to load users.',
        });
      });

    return () => controller.abort();
  }, [api, page, rowsPerPage, roleFilter, debouncedSearch, sortConfig, queryKey]);

  const loading = listState.settledKey !== queryKey;
  const { users, total, error: listError } = listState;

  function openDeactivateModal(target: AdminUser) {
    setActionError(null);
    setDeactivateTarget(target);
  }

  async function handleConfirmDeactivate() {
    if (!deactivateTarget || submitting) return;
    setSubmitting(true);
    setActionError(null);

    const res = await deactivateUser(api, deactivateTarget.id);
    setSubmitting(false);

    if (!res.success) {
      setActionError(res.error.message);
      showToast(res.error.message, 'error');
      return;
    }

    showToast(`${deactivateTarget.fullName} has been deactivated.`, 'info');
    setDeactivateTarget(null);
    refreshData();
  }

  const columns: AppTableColumn<AdminUser>[] = [
    {
      key: 'fullName',
      title: 'User',
      sortable: true,
      render: (row) => {
        const isSelf = currentUser?.id === row.id;
        return (
          <div className="min-w-[180px]">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-base-content">
                {row.fullName}
              </p>
              {isSelf && (
                <span className="rounded bg-primary/12 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                  You
                </span>
              )}
            </div>
            <p className="mt-0.5 font-mono text-[11px] text-base-content/60">
              {row.id.slice(0, 8)}…
            </p>
          </div>
        );
      },
    },
    {
      key: 'email',
      title: 'Contact',
      sortable: true,
      render: (row) => (
        <div className="min-w-[180px] text-xs">
          <p className="text-base-content/85">{row.email}</p>
          <p className="mt-0.5 text-base-content/60">
            {row.phone || 'No phone'}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      title: 'Role',
      render: (row) => <RoleBadge role={row.role} />,
    },
    {
      key: 'createdAt',
      title: 'Created',
      sortable: true,
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-base-content/70">
          {formatAdminDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      render: (row) => (
        <UserStatusBadge deactivated={Boolean(row.deletedAt)} />
      ),
    },
    {
      key: 'actions',
      title: 'Actions',
      className: 'text-right',
      render: (row) => {
        const isSelf = currentUser?.id === row.id;
        const isAdmin = row.role === 'ADMIN';
        const isDeactivated = Boolean(row.deletedAt);
        const disabled = isSelf || isAdmin || isDeactivated;
        const reason = isSelf
          ? 'You cannot deactivate your own account'
          : isAdmin
            ? 'Admin accounts cannot be deactivated'
            : isDeactivated
              ? 'User is already deactivated'
              : `Deactivate ${row.fullName}`;

        return (
          <div className="flex justify-end">
            <span
              className={
                disabled
                  ? 'tooltip tooltip-left before:text-[11px] before:font-medium'
                  : undefined
              }
              data-tip={disabled ? reason : undefined}
            >
              <button
                type="button"
                disabled={disabled}
                aria-label={reason}
                onClick={() => openDeactivateModal(row)}
                className="btn btn-xs gap-1 rounded-lg border border-error/40 bg-transparent text-xs font-semibold text-error shadow-none hover:border-error hover:bg-error/10 disabled:cursor-not-allowed disabled:border-base-content/15 disabled:bg-transparent disabled:text-base-content/60"
              >
                <Icon name="trash" size={13} />
                Deactivate
              </button>
            </span>
          </div>
        );
      },
    },
  ];

  const sortSelectValue: `${UserSortField}:${'ASC' | 'DESC'}` = `${
    (SORTABLE_FIELDS.has(sortConfig.key)
      ? sortConfig.key
      : 'createdAt') as UserSortField
  }:${sortConfig.direction === 'asc' ? 'ASC' : 'DESC'}`;

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div>
        <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
          User Management
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Inspect platform accounts across all roles and deactivate compromised
          or inactive non-admin accounts.
        </p>
      </div>

      {/* Filters & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Icon
            name="search"
            size={15}
            className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-base-content/60"
          />
          <AppInput
            type="search"
            size="sm"
            radius="full"
            block
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(0);
            }}
            placeholder="Search name, email, or phone..."
            aria-label="Search users"
            className="!pl-9"
          />
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <AppSelect
            size="sm"
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value as UserRoleFilter);
              setPage(0);
            }}
            options={ROLE_OPTIONS}
            className="w-full sm:w-36"
          />

          <AppSelect
            size="sm"
            aria-label="Sort users"
            value={sortSelectValue}
            onChange={(event) => {
              const [key, dir] = event.target.value.split(':') as [
                UserSortField,
                'ASC' | 'DESC',
              ];
              setSortConfig({
                key,
                direction: dir === 'ASC' ? 'asc' : 'desc',
              });
              setPage(0);
            }}
            options={SORT_OPTIONS}
            className="w-full sm:w-44"
          />
        </div>
      </div>

      {listError && (
        <AdminAlertBanner
          title="Could not load users"
          message={listError}
          onRetry={refreshData}
        />
      )}

      {/* Users Table */}
      <AppTable
        columns={columns}
        data={users}
        rowKey="id"
        loading={loading}
        loadingRowCount={5}
        ariaLabel="Platform users"
        sortConfig={sortConfig}
        onSortChange={(next) => {
          setSortConfig(next);
          setPage(0);
        }}
        emptyIcon={<Icon name="users" size={24} />}
        emptyMessage={
          debouncedSearch || roleFilter !== 'ALL'
            ? 'No matching users found'
            : 'No active users found'
        }
        emptyDescription={
          debouncedSearch || roleFilter !== 'ALL'
            ? 'Try clearing your search or selecting All roles.'
            : 'Registered platform users will appear here.'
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

      {/* Deactivate Confirmation Modal */}
      <AppModal
        open={Boolean(deactivateTarget)}
        onClose={() => !submitting && setDeactivateTarget(null)}
        title="Deactivate user account?"
        subtitle={
          deactivateTarget
            ? `${deactivateTarget.fullName} (${deactivateTarget.email})`
            : undefined
        }
        size="sm"
        actions={
          <>
            <AppButton
              variant="secondary"
              size="sm"
              disabled={submitting}
              onClick={() => setDeactivateTarget(null)}
            >
              Cancel
            </AppButton>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmDeactivate()}
              className="btn btn-error btn-sm rounded-lg text-white"
            >
              {submitting && (
                <span className="loading loading-spinner loading-xs" />
              )}
              Deactivate Account
            </button>
          </>
        }
      >
        <div className="grid gap-3">
          {actionError && (
            <AdminAlertBanner
              title="Deactivation failed"
              message={actionError}
            />
          )}
          <p className="text-sm leading-relaxed text-base-content/75">
            Deactivating{' '}
            <strong className="text-base-content">
              {deactivateTarget?.fullName}
            </strong>{' '}
            immediately revokes their platform access and records a{' '}
            <code className="rounded bg-base-200 px-1 py-0.5 text-xs">
              USER_DEACTIVATED
            </code>{' '}
            entry in the audit log.
          </p>
        </div>
      </AppModal>
    </div>
  );
}
