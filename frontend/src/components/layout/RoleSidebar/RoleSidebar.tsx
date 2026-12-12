'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, LogOut, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AppBadge } from '@/components/Blocks/Badge';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { RoleSidebarProps } from './types';

type Theme = 'light' | 'dark';

function isItemActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem('homebridge-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function useThemeSync() {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    const apply = (next: Theme) => {
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };

    apply(getInitialTheme());

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = (event: MediaQueryListEvent) => {
      try {
        if (window.localStorage.getItem('homebridge-theme')) return;
      } catch {
        // Ignore storage errors.
      }
      apply(event.matches ? 'dark' : 'light');
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'homebridge-theme') apply(getInitialTheme());
    };
    const onCustom = () => apply(getInitialTheme());

    media.addEventListener('change', onSystemChange);
    window.addEventListener('storage', onStorage);
    window.addEventListener('homebridge:theme-change', onCustom);
    return () => {
      media.removeEventListener('change', onSystemChange);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('homebridge:theme-change', onCustom);
    };
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      window.localStorage.setItem('homebridge-theme', next);
    } catch {
      // Ignore storage errors.
    }
    window.dispatchEvent(new Event('homebridge:theme-change'));
  };

  return { theme, toggleTheme };
}

export function RoleSidebar({
  brandHref = '/',
  identity,
  navItems,
  onSignOut,
  signOutLabel = 'Sign out',
  onNavigate,
  className = '',
}: RoleSidebarProps) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const { theme, toggleTheme } = useThemeSync();

  const handleSignOut = async () => {
    onNavigate?.();
    if (onSignOut) {
      await onSignOut();
    } else {
      await logout();
    }
  };

  return (
    <aside
      aria-label="Workspace navigation"
      className={`flex h-full w-64 shrink-0 flex-col border-r border-base-content/10 bg-base-100 text-base-content ${className}`}
    >
      {/* Brand header */}
      <div className="px-5 pt-6 pb-4">
        <Link
          href={brandHref}
          onClick={onNavigate}
          aria-label="HomeBridge home"
          className="inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-base-content no-underline"
        >
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-content shadow-sm shadow-primary/25">
            <Building2 size={17} strokeWidth={2.2} aria-hidden />
          </span>
          <span>
            Home<span className="text-primary">Bridge</span>
          </span>
        </Link>

        {/* Role / Organization identity summary card */}
        {identity && (
          <div className="mt-5 rounded-xl border border-base-content/10 bg-base-200/70 p-3">
            <p className="truncate text-[13px] font-bold text-base-content">
              {identity.title}
            </p>
            {(identity.subtitle || identity.badge) && (
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                {identity.subtitle && (
                  <span className="truncate text-[11px] font-medium text-base-content/60">
                    {identity.subtitle}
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
        )}
      </div>

      {/* Navigation items */}
      <nav aria-label="Sidebar links" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="grid gap-1">
          {navItems.map((item) => {
            const active = isItemActive(pathname, item.href, item.exact);
            const showBadge =
              item.badge !== undefined &&
              item.badge !== null &&
              item.badge !== 0 &&
              item.badge !== '0';

            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    active
                      ? 'bg-primary/10 font-semibold text-primary'
                      : 'font-medium text-base-content/75 hover:bg-base-200 hover:text-base-content'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`grid size-5 shrink-0 place-items-center ${
                      active ? 'text-primary' : 'text-base-content/55'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {showBadge && (
                    <span
                      className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                        active
                          ? 'bg-primary text-primary-content'
                          : 'bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer actions: Theme toggle + Sign out */}
      <div className="mt-auto border-t border-base-content/10 p-3">
        <div className="grid gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-base-content/75 transition-colors hover:bg-base-200 hover:text-base-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="grid size-5 shrink-0 place-items-center text-base-content/55">
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </span>
            <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-base-content/75 transition-colors hover:bg-error/10 hover:text-error focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="grid size-5 shrink-0 place-items-center text-base-content/55">
              <LogOut size={17} />
            </span>
            <span>{signOutLabel}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
