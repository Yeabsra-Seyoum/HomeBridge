'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useThemeSync } from '@/components/layout/RoleSidebar/RoleSidebar';
import { useAuth } from '@/features/auth/hooks/useAuth';

export function VerificationStatusShell({
  children,
}: {
  children: ReactNode;
}) {
  const { logout } = useAuth();
  const { theme, toggleTheme } = useThemeSync();

  return (
    <div className="flex min-h-screen flex-col bg-base-200/45 text-base-content">
      <header className="border-b border-base-content/10 bg-base-100">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            aria-label="HomeBridge home"
            className="inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-base-content no-underline"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-content">
              <Icon name="homebridge" size={18} strokeWidth={2.1} />
            </span>
            <span>
              Home<span className="text-primary">Bridge</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="grid size-9 place-items-center rounded-lg border border-base-content/15 text-base-content hover:border-primary/40 hover:text-primary"
            >
              {theme === 'light' ? (
                <Icon name="moon" size={16} />
              ) : (
                <Icon name="sun" size={16} />
              )}
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="btn btn-ghost btn-sm h-9 min-h-0 gap-2 rounded-lg border border-base-content/15 bg-base-100 px-3 text-xs font-semibold text-base-content shadow-none hover:border-error/40 hover:bg-error/10 hover:text-error"
            >
              <Icon name="logout" size={14} />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center px-4">
        {children}
      </main>
    </div>
  );
}
