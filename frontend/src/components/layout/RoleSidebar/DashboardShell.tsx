'use client';

import Link from 'next/link';
import { Building2, Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RoleSidebar, useThemeSync } from './RoleSidebar';
import type { DashboardShellProps } from './types';

export function DashboardShell({
  brandHref = '/',
  identity,
  navItems,
  onSignOut,
  signOutLabel,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useThemeSync();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen w-full bg-base-200/45 text-base-content">
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">
        <RoleSidebar
          brandHref={brandHref}
          identity={identity}
          navItems={navItems}
          onSignOut={onSignOut}
          signOutLabel={signOutLabel}
        />
      </div>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-base-content/10 bg-base-100 px-4 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="grid size-9 place-items-center rounded-lg border border-base-content/15 text-base-content hover:bg-base-200"
            >
              <Menu size={18} />
            </button>
            <Link
              href={brandHref}
              className="inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-base-content no-underline"
            >
              <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-content">
                <Building2 size={15} aria-hidden />
              </span>
              <span>
                Home<span className="text-primary">Bridge</span>
              </span>
            </Link>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="grid size-9 place-items-center rounded-full border border-base-content/15 text-base-content hover:border-primary/40 hover:text-primary"
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </header>

        {/* Page content */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full max-w-[82vw] shadow-2xl">
            <RoleSidebar
              brandHref={brandHref}
              identity={identity}
              navItems={navItems}
              onSignOut={onSignOut}
              signOutLabel={signOutLabel}
              onNavigate={() => setMobileOpen(false)}
            />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3 grid size-8 place-items-center rounded-lg text-base-content/60 hover:bg-base-200 hover:text-base-content"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
