'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppBadge } from '@/components/Blocks/Badge';
import NotificationMenu from '@/components/Blocks/notifications/components/NotificationMenu';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { RoleSidebar, useThemeSync } from '../Sidebar/AppSidebar';
import type { DashboardShellProps } from '../Sidebar/types';

const SIDEBAR_STORAGE_KEY = 'homebridge:sidebar-collapsed';
const SIDEBAR_EVENT = 'homebridge:sidebar-collapsed-change';

function readCollapsed() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function subscribeCollapsed(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => { };
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(SIDEBAR_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(SIDEBAR_EVENT, onStoreChange);
  };
}

function toggleCollapsedPreference() {
  if (typeof window === 'undefined') return;
  const next = !readCollapsed();
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
  } catch {
    // Ignore storage errors.
  }
  window.dispatchEvent(new Event(SIDEBAR_EVENT));
}

export function DashboardShell({
  brandHref = '/',
  identity,
  navItems,
  onSignOut,
  signOutLabel,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout } = useAuth();
  const collapsed = useSyncExternalStore(
    subscribeCollapsed,
    readCollapsed,
    () => false,
  );
  const { theme, toggleTheme } = useThemeSync();

  async function handleSignOut() {
    if (onSignOut) {
      await onSignOut();
    } else {
      await logout();
    }
  }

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
      <div className="hidden lg:sticky lg:top-0 lg:z-40 lg:block lg:h-screen">
        <RoleSidebar
          brandHref={brandHref}
          navItems={navItems}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsedPreference}
          onSignOut={onSignOut}
          signOutLabel={signOutLabel}
        />
      </div>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top workspace navbar with notifications and theme toggle */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-base-content/10 bg-base-100 px-4 sm:px-5 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-base-content/15 text-base-content hover:bg-base-200 lg:hidden"
            >
              <Icon name="menu" size={18} />
            </button>
            <Link
              href={brandHref}
              className="inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-base-content no-underline lg:hidden"
            >
              <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-content">
                <Icon name="homebridge" size={16} strokeWidth={2.1} />
              </span>
              <span>
                Home<span className="text-primary">Bridge</span>
              </span>
            </Link>
            {identity && (
              <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
                <span className="truncate text-sm font-semibold text-base-content">
                  {identity.title}
                </span>
                {identity.subtitle && (
                  <span className="truncate text-xs text-base-content/50">
                    · {identity.subtitle}
                  </span>
                )}
                {identity.badge && (
                  <AppBadge tone={identity.badge.tone} size="sm">
                    {identity.badge.label}
                  </AppBadge>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="btn btn-ghost btn-circle h-10 min-h-0 w-10 shrink-0 border border-base-content/15 bg-transparent p-0 text-base-content shadow-none hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
            >
              {theme === 'light' ? (
                <Icon name="moon" size={18} />
              ) : (
                <Icon name="sun" size={18} />
              )}
            </button>
            <NotificationMenu />
            <details className="dropdown dropdown-end">
              <summary
                aria-label="Open profile menu"
                className="btn btn-ghost btn-circle h-10 min-h-0 w-10 shrink-0 border border-base-content/15 bg-transparent p-0 text-base-content shadow-none hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
              >
                <Icon name="user" size={18} />
              </summary>
              <ul className="dropdown-content menu z-50 mt-2 w-52 rounded-box border border-base-content/10 bg-base-100 p-2 shadow-xl">
                <li>
                  <Link href="/" className="font-medium">
                    View Public Site
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="text-error"
                  >
                    Sign Out
                  </button>
                </li>
              </ul>
            </details>
          </div>
        </header>

        {/* Page content */}
        <main className="w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-5 lg:px-6 lg:py-6">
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
              <Icon name="close" size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
