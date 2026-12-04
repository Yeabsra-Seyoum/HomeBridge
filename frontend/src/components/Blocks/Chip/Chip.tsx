import type { ReactNode } from 'react';
import { X } from 'lucide-react';

export interface ChipProps {
  /** Text label shown inside the pill. */
  label: ReactNode;
  /** Optional count badge rendered after the label. */
  count?: number;
  /** Optional leading icon (Lucide component or any ReactNode). */
  icon?: ReactNode;
  /** Whether the chip is in the selected/active state. */
  selected?: boolean;
  /** If provided, renders a × button and calls this handler when clicked. */
  onRemove?: () => void;
  /** Called when the chip body is clicked. */
  onClick?: () => void;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}

export function Chip({
  label,
  count,
  icon,
  selected = false,
  onRemove,
  onClick,
  size = 'md',
  disabled = false,
  className = '',
}: ChipProps) {
  const base =
    'inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors duration-150 select-none';

  const sizeClasses =
    size === 'sm'
      ? 'h-7 px-3 text-[12px]'
      : 'h-8 px-3.5 text-[13px]';

  const stateClasses = selected
    ? 'border-primary bg-primary/10 text-primary'
    : 'border-base-content/15 bg-base-100 text-base-content/70 hover:border-primary/40 hover:bg-primary/5 hover:text-primary';

  const disabledClasses = disabled
    ? 'pointer-events-none opacity-50'
    : 'cursor-pointer';

  return (
    <span
      role={onClick || onRemove ? 'button' : undefined}
      aria-pressed={onClick ? selected : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : onClick ? 0 : undefined}
      onClick={disabled ? undefined : onClick}
      onKeyDown={
        onClick && !disabled
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`${base} ${sizeClasses} ${stateClasses} ${disabledClasses} ${className}`}
    >
      {icon && (
        <span className="shrink-0" aria-hidden>
          {icon}
        </span>
      )}

      <span>{label}</span>

      {count !== undefined && (
        <span
          className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${
            selected
              ? 'bg-primary/20 text-primary'
              : 'bg-base-content/10 text-base-content/60'
          }`}
        >
          {count}
        </span>
      )}

      {onRemove && (
        <button
          type="button"
          aria-label="Remove filter"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="-mr-1 ml-0.5 grid size-4 shrink-0 place-items-center rounded-full hover:bg-primary/20"
          tabIndex={disabled ? -1 : 0}
          disabled={disabled}
        >
          <X size={10} strokeWidth={2.5} />
        </button>
      )}
    </span>
  );
}
