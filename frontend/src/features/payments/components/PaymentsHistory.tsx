'use client';

import { ArrowRight, Download, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';

import { AppButton } from '@/components/Blocks/Button';
import { AppSelect } from '@/components/Blocks/Selector';
import { formatMoney } from '@/lib/format';

import type { PaymentStatus } from '../types/payment';
import {
  paymentsToCsv,
  type PaymentRow,
  type PaymentsSummary,
} from '../utils/payment-view';
import {
  PaymentDescription,
  PaymentStatusBadge,
  RetryLink,
} from './PaymentParts';
import PaymentsTable from './PaymentsTable';

type Filter = 'all' | 'paid' | 'processing' | 'failed';

const filters: { value: Filter; label: string; statuses: PaymentStatus[] }[] = [
  { value: 'all', label: 'All', statuses: [] },
  { value: 'paid', label: 'Paid', statuses: ['PAID', 'VERIFIED'] },
  { value: 'processing', label: 'Processing', statuses: ['PENDING'] },
  { value: 'failed', label: 'Failed', statuses: ['FAILED'] },
];

const ranges = [
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function matchesFilter(row: PaymentRow, filter: Filter) {
  const statuses = filters.find((item) => item.value === filter)?.statuses;
  return !statuses?.length || statuses.includes(row.status);
}

function SummaryTile({
  label,
  value,
  note,
  tone = 'default',
  className = '',
}: {
  label: string;
  value: string;
  note: ReactNode;
  tone?: 'default' | 'amber';
  className?: string;
}) {
  return (
    <div
      className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${className} ${
        tone === 'amber'
          ? 'border-amber-500/30 bg-amber-500/10'
          : 'border-base-content/10 bg-base-100'
      }`}
    >
      <p
        className={`text-sm ${
          tone === 'amber'
            ? 'font-medium text-amber-800 [[data-theme=dark]_&]:text-amber-300'
            : 'text-base-content/60'
        }`}
      >
        {label}
      </p>
      <p className="mt-1 text-xl font-extrabold tracking-tight tabular-nums max-[400px]:text-lg sm:text-2xl">
        {value}
      </p>
      <div className="mt-1 text-sm text-base-content/65">{note}</div>
    </div>
  );
}

function NoPayments() {
  return (
    <div className="card mt-8 items-center gap-3 border border-dashed border-base-content/20 bg-base-100 px-6 py-14 text-center">
      <span
        aria-hidden="true"
        className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary"
      >
        <Wallet size={22} />
      </span>
      <h2 className="text-lg font-bold">No payments yet</h2>
      <p className="max-w-sm text-sm text-base-content/65">
        Pay a deposit after you sign a contract.
      </p>
      <AppButton href="/contracts" size="sm" className="mt-2 rounded-lg">
        Go to contracts
      </AppButton>
    </div>
  );
}

function downloadCsv(rows: PaymentRow[]) {
  // The leading BOM makes Excel read the file as UTF-8.
  const blob = new Blob(['\uFEFF', paymentsToCsv(rows)], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'homebridge-payments.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export default function PaymentsHistory({
  rows,
  summary,
}: {
  rows: PaymentRow[];
  summary: PaymentsSummary;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [range, setRange] = useState('90');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Taken once, so the list does not shift while the page is open.
  const [now] = useState(() => Date.now());
  const inRange = rows.filter(
    (row) =>
      range === 'all' ||
      now - new Date(row.createdAt).getTime() <= Number(range) * DAY_MS,
  );
  const visible = inRange.filter((row) => matchesFilter(row, filter));
  const pageRows = visible.slice(page * rowsPerPage, (page + 1) * rowsPerPage);

  const { nextDue } = summary;

  return (
    <section
      aria-labelledby="payments-title"
      className="mx-auto w-[calc(100%-32px)] max-w-[1200px] pt-4 pb-16 max-[520px]:w-[calc(100%-20px)]"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1
            id="payments-title"
            className="text-[clamp(26px,3vw,34px)] font-extrabold tracking-tight"
          >
            Payments
          </h1>
          <p className="mt-1 text-sm text-base-content/60">
            Every payment is linked to a signed contract.
          </p>
        </div>
        {rows.length > 0 && (
          <AppButton
            variant="secondary"
            size="sm"
            className="gap-1.5 rounded-lg"
            onClick={() => downloadCsv(visible)}
            disabled={visible.length === 0}
          >
            <Download aria-hidden="true" size={15} />
            Export CSV
          </AppButton>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <SummaryTile
          label="Total paid"
          value={formatMoney(summary.totalPaid)}
          note={`across ${summary.paidContracts} ${summary.paidContracts === 1 ? 'contract' : 'contracts'}`}
        />
        <SummaryTile
          label="Processing"
          value={formatMoney(summary.processing)}
          note={`${summary.processingCount} ${summary.processingCount === 1 ? 'payment' : 'payments'}`}
        />
        {nextDue ? (
          <SummaryTile
            label="Next due"
            tone="amber"
            className="col-span-2 sm:col-span-1"
            value={formatMoney(nextDue.amount)}
            note={
              <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="min-w-0 truncate">{nextDue.description}</span>
                <Link
                  href={`/payments/checkout?contractId=${nextDue.contractId}`}
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Pay now
                  <ArrowRight aria-hidden="true" size={14} />
                </Link>
              </span>
            }
          />
        ) : (
          <SummaryTile
            label="Next due"
            className="col-span-2 sm:col-span-1"
            value="Nothing due"
            note="You're up to date."
          />
        )}
      </div>

      {rows.length === 0 ? (
        <NoPayments />
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter payments"
              className="flex flex-wrap gap-2"
            >
              {filters.map((item) => {
                const selected = filter === item.value;
                const count = inRange.filter((row) =>
                  matchesFilter(row, item.value),
                ).length;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setFilter(item.value);
                      setPage(0);
                    }}
                    className={`btn btn-sm gap-1.5 rounded-full shadow-none ${
                      selected
                        ? 'btn-primary'
                        : 'border-base-content/15 bg-base-100 font-medium hover:border-primary/50 hover:bg-primary/10'
                    }`}
                  >
                    {item.label}
                    <span
                      className={`text-xs tabular-nums ${selected ? 'opacity-90' : 'text-base-content/60'}`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            <AppSelect
              size="sm"
              aria-label="Date range"
              value={range}
              onChange={(event) => {
                setRange(event.target.value);
                setPage(0);
              }}
              options={ranges}
              wrapperClassName="w-full sm:w-44"
              className="w-full sm:w-44"
            />
          </div>

          <div className="mt-4 hidden md:block">
            <PaymentsTable
              rows={pageRows}
              pagination={{
                page,
                rowsPerPage,
                total: visible.length,
                onPageChange: setPage,
                onRowsPerPageChange: (size) => {
                  setRowsPerPage(size);
                  setPage(0);
                },
              }}
            />
          </div>

          <div className="mt-4 md:hidden">
            {visible.length > 0 ? (
              <ul className="grid gap-3">
                {visible.map((row) => (
                  <li
                    key={row.id}
                    className="card min-w-0 gap-3 border border-base-content/10 bg-base-100 p-4"
                  >
                    <PaymentDescription row={row} />
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold tabular-nums">
                          {formatMoney(row.amount, row.currency)}
                        </span>
                        <PaymentStatusBadge row={row} />
                      </div>
                      <RetryLink row={row} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="card border border-base-content/10 bg-base-100 p-6 text-center text-sm text-base-content/65">
                No payments here. Try another filter or a longer date range.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
