export const otpBoxBase =
  'h-14 w-[46px] rounded-[11px] border bg-base-100 text-center text-2xl font-semibold text-base-content caret-primary outline-none transition-colors sm:h-[72px] sm:w-[62px] sm:text-3xl disabled:cursor-not-allowed disabled:opacity-60';

export const otpBoxState = {
  idle: 'border-base-300 focus:border-primary focus:ring-4 focus:ring-primary/15',
  filled:
    'border-base-content/30 focus:border-primary focus:ring-4 focus:ring-primary/15',
  error: 'border-error text-error focus:ring-4 focus:ring-error/15',
} as const;
