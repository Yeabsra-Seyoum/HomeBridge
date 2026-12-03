import type { ReactNode } from 'react';
import { AuthLogo } from './AuthLogo';

// Verify and reset screens: a centred card on a soft surface.
export function CenteredAuthCard({
  headerAside,
  children,
  footnote,
}: {
  headerAside?: ReactNode;
  children: ReactNode;
  footnote?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-base-200">
      <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-10">
        <AuthLogo size="sm" />
        {headerAside}
      </header>
      <div className="flex flex-1 flex-col items-center px-4 pb-10 pt-4 sm:justify-center sm:pt-0">
        <section className="w-full max-w-[460px] rounded-2xl bg-base-100 p-6 shadow-[0_12px_40px_-12px_rgba(17,24,39,0.18)] sm:border sm:border-base-300 sm:p-8">
          {children}
        </section>
        {footnote && (
          <p className="mt-5 text-center text-xs text-base-content/55">
            {footnote}
          </p>
        )}
      </div>
    </div>
  );
}
