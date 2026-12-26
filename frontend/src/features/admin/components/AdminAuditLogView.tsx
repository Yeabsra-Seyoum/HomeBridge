'use client';

// Read-only audit log table from GET /admin/audit-logs.
import { useMemo, useState } from 'react';
import { AppBox } from '@/components/Blocks/Box';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { AppInput } from '@/components/Blocks/Input';
import { AppTable, type AppTableColumn } from '@/components/Blocks/AppTable';
import { Icon } from '@/components/ui/Icon';
import type { AdminAuditRow } from '../api/admin';

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Addis_Ababa',
  }).format(new Date(iso));
}

export function AdminAuditLogView({ entries }: { entries: AdminAuditRow[] }) {
  const [search, setSearch] = useState('');
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) =>
      `${entry.entityType} ${entry.action} ${entry.actorName} ${entry.actorEmail} ${entry.reason ?? ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [entries, search]);

  const columns: AppTableColumn<AdminAuditRow>[] = [
    {
      key: 'createdAt',
      title: 'When',
      render: (row) => (
        <span className="whitespace-nowrap text-sm text-base-content/85">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actorName',
      title: 'Actor',
      render: (row) => (
        <div className="min-w-[160px]">
          <p className="truncate text-sm font-semibold text-base-content">{row.actorName}</p>
          <p className="truncate text-xs text-base-content/55">{row.actorEmail}</p>
        </div>
      ),
    },
    {
      key: 'action',
      title: 'Action',
      render: (row) => (
        <div className="max-w-[280px]">
          <span className="whitespace-nowrap rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
            {row.action}
          </span>
          {row.reason ? (
            <p className="mt-1.5 text-xs text-base-content/60">{row.reason}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'entityType',
      title: 'Entity',
      render: (row) => (
        <div className="min-w-[180px] text-sm text-base-content/85">
          <p>{row.entityType}</p>
          <p className="truncate font-mono text-xs text-base-content/50">{row.entityId}</p>
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
          Audit log
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Every moderation and account decision recorded by the platform.
        </p>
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
          placeholder="Search the log..."
          aria-label="Search the audit log"
          className="!pl-9"
        />
      </div>
      {visible.length === 0 ? (
        <AppBox bordered radius="xl" padding={0} className="border-dashed border-base-content/15">
          <AppEmptyState
            icon={<Icon name="file-text" size={22} />}
            title="No audit entries"
            description="Decisions appear here as soon as they are recorded."
          />
        </AppBox>
      ) : (
        <AppTable
          columns={columns}
          data={visible}
          rowKey="id"
          ariaLabel="Admin audit log"
          emptyIcon={<Icon name="file-text" size={24} />}
          emptyMessage="No audit entries"
          emptyDescription="Decisions appear here as soon as they are recorded."
        />
      )}
    </div>
  );
}
