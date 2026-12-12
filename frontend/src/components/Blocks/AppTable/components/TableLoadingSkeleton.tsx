import { Skeleton } from '@/components/Blocks/Skeleton';
import { appTableClasses } from '../variants';

interface TableLoadingSkeletonProps {
  columns: number;
  rows?: number;
  selectable?: boolean;
}

const PRIMARY_WIDTHS = ['w-36', 'w-44', 'w-32', 'w-40', 'w-28'];
const CELL_WIDTHS = ['w-24', 'w-28', 'w-20', 'w-32', 'w-16'];

export function TableLoadingSkeleton({
  columns,
  rows = 5,
  selectable,
}: TableLoadingSkeletonProps) {
  return (
    <tbody className={appTableClasses.body} aria-busy="true" aria-label="Loading table rows">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <tr key={rowIndex} className={appTableClasses.row}>
          {selectable && (
            <td className="w-12 px-4 py-4">
              <Skeleton className="size-4 rounded" />
            </td>
          )}

          {Array.from({ length: columns }).map((_, columnIndex) => {
            const isFirst = columnIndex === 0;
            const isLast = columns > 2 && columnIndex === columns - 1;
            const widthClass = isFirst
              ? PRIMARY_WIDTHS[rowIndex % PRIMARY_WIDTHS.length]
              : CELL_WIDTHS[(rowIndex + columnIndex) % CELL_WIDTHS.length];

            return (
              <td key={columnIndex} className={appTableClasses.normalCell}>
                {isFirst ? (
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-5 shrink-0 rounded-md" />
                    <Skeleton className={`h-3 rounded-full ${widthClass}`} />
                  </div>
                ) : isLast ? (
                  <div className="flex items-center justify-end gap-1.5">
                    <Skeleton className="h-3 w-14 rounded-full" />
                  </div>
                ) : (
                  <Skeleton className={`h-3 rounded-full ${widthClass}`} />
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  );
}
