import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AppSelect } from '@/components/Blocks/Selector';
import type { AppTablePagination } from '../types';

interface TablePaginationControlProps {
  pagination: AppTablePagination;
}

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50].map((size) => ({
  value: String(size),
  label: String(size),
}));

export function TablePaginationControl({
  pagination,
}: TablePaginationControlProps) {
  const {
    page,
    rowsPerPage,
    total,
    onPageChange,
    onRowsPerPageChange,
  } = pagination;

  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage));
  const start = total === 0 ? 0 : page * rowsPerPage + 1;
  const end = Math.min((page + 1) * rowsPerPage, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 px-4 py-2.5 text-xs">
      <div className="hidden items-center gap-1.5 text-base-content/60 sm:flex">
        <span>Showing</span>
        <span className="font-medium text-base-content">{start}</span>
        <span>to</span>
        <span className="font-medium text-base-content">{end}</span>
        <span>of</span>
        <span className="font-medium text-base-content">{total}</span>
      </div>

      <div className="ml-auto flex items-center gap-3 text-base-content/65">
        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap">Rows per page:</span>
          <AppSelect
            size="sm"
            variant="bordered"
            radius="md"
            aria-label="Rows per page"
            value={String(rowsPerPage)}
            options={PAGE_SIZE_OPTIONS}
            onChange={(event) =>
              onRowsPerPageChange?.(Number(event.target.value))
            }
            disabled={!onRowsPerPageChange}
            className="h-8 min-h-0 w-16 pl-2.5 pr-7 text-xs font-medium text-base-content"
          />
        </div>

        <div className="flex items-center gap-1">
          <span
            className="tooltip tooltip-top before:z-50 after:z-50 before:text-[11px] before:font-medium"
            data-tip="Previous page"
          >
            <button
              type="button"
              className="btn btn-xs btn-ghost btn-square"
              aria-label="Previous page"
              disabled={page <= 0}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={14} />
            </button>
          </span>

          <span
            className="tooltip tooltip-top tooltip-end before:z-50 after:z-50 before:text-[11px] before:font-medium"
            data-tip="Next page"
          >
            <button
              type="button"
              className="btn btn-xs btn-ghost btn-square"
              aria-label="Next page"
              disabled={page >= totalPages - 1}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight size={14} />
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}