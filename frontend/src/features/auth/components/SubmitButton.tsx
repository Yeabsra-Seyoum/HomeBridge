import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

// The single primary action on each screen. Stays enabled so submitting can
// reveal errors; shows a spinner and a new label while working.
export function SubmitButton({
  children,
  loadingLabel,
  loading,
  disabled,
  arrow = true,
  sticky = false,
  onClick,
  type = 'submit',
}: {
  children: ReactNode;
  loadingLabel: string;
  loading?: boolean;
  disabled?: boolean;
  arrow?: boolean;
  // Below 768px the primary button sticks to the bottom of the screen.
  sticky?: boolean;
  onClick?: () => void;
  type?: 'submit' | 'button';
}) {
  const button = (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className="btn btn-primary h-[46px] min-h-0 w-full gap-2 rounded-[11px] text-[15px] font-semibold shadow-none disabled:bg-primary/60 disabled:text-primary-content"
    >
      {loading ? (
        <>
          <span className="loading loading-spinner loading-sm" aria-hidden />
          {loadingLabel}
        </>
      ) : (
        <>
          {children}
          {arrow && <ArrowRight size={17} aria-hidden />}
        </>
      )}
    </button>
  );

  if (!sticky) return button;
  return (
    <div className="max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:border-t max-md:border-base-300 max-md:bg-base-100 max-md:px-5 max-md:py-3">
      {button}
    </div>
  );
}
