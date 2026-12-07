import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { AppButton } from '@/components/Blocks/Button';

// The single primary action on each screen. Stays enabled so submitting can
// reveal errors; shows a spinner and a new label while working.
export function SubmitButton({
  children,
  loadingLabel,
  loading,
  disabled,
  arrow = true,
  onClick,
  type = 'submit',
}: {
  children: ReactNode;
  loadingLabel: string;
  loading?: boolean;
  disabled?: boolean;
  arrow?: boolean;
  onClick?: () => void;
  type?: 'submit' | 'button';
}) {
  return (
    <AppButton
      type={type}
      onClick={onClick}
      disabled={disabled}
      loading={loading}
      block
      className="h-12 gap-2 rounded-field text-base font-semibold shadow-lg shadow-primary/20 disabled:bg-primary/60 disabled:text-primary-content"
    >
      {loading ? (
        loadingLabel
      ) : (
        <>
          {children}
          {arrow && <ArrowRight size={17} aria-hidden />}
        </>
      )}
    </AppButton>
  );
}
