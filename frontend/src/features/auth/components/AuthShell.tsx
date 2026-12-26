import type { ReactNode } from 'react';
import { AuthLogo } from './AuthLogo';

// Every auth screen: one centred card on a quiet grid with a soft glow.
// Colours, radii and shadows all come from the daisyUI theme, so light and
// dark mode follow the rest of the site.
export function AuthShell({
  headerAside,
  cardClassName = 'max-w-md',
  children,
  footnote,
}: {
  headerAside?: ReactNode;
  cardClassName?: string;
  children: ReactNode;
  footnote?: ReactNode;
}) {
  return (
    <div className="relative isolate flex min-h-screen w-full flex-col overflow-hidden bg-base-200">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-base-300)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-base-300)_1px,transparent_1px)] bg-size-[3rem_3rem] opacity-40 mask-[radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 -z-10 size-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-3xl"
      />

      <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-10">
        <AuthLogo />
        {headerAside}
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-10">
        <section
          className={`relative w-full ${cardClassName} overflow-hidden rounded-box border border-base-300 bg-base-100/85 p-6 shadow-xl shadow-primary/5 backdrop-blur-xl sm:p-8`}
        >
          <span
            aria-hidden
            className="absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-primary to-transparent"
          />
          {children}
        </section>
        {footnote && (
          <p className="mt-5 text-center text-xs text-base-content/60">
            {footnote}
          </p>
        )}
      </main>
    </div>
  );
}
