'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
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
  navItems,
  onSignOut,
  signOutLabel = 'Sign out',
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  className = '',
}: RoleSidebarProps) {
  const pathname = usePathname();
  const { logout } = useAuth();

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
      className={`flex h-full shrink-0 flex-col border-r border-base-content/10 bg-base-100 text-base-content transition-[width] duration-200 ${
        collapsed ? 'w-20' : 'w-72'
      } ${className}`}
    >
      {/* Brand header & collapse/expand toggle */}
      <div
        className={`flex items-center pt-5 pb-4 ${
          collapsed ? 'justify-center px-3' : 'justify-between gap-2 px-5'
        }`}
      >
        {collapsed && onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            aria-expanded={false}
            data-tip="Expand sidebar"
            className="tooltip tooltip-right group relative grid size-9 place-items-center rounded-lg before:z-50 after:z-50 before:text-[11px] before:font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-content shadow-sm shadow-primary/25 transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0">
              <Icon name="homebridge" size={18} strokeWidth={2.1} />
            </span>
            <span className="absolute inset-0 grid scale-95 place-items-center rounded-lg border border-primary/40 bg-primary/10 text-primary opacity-0 transition-all group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100">
              <Icon name="chevrons-left" size={16} className="rotate-180" />
            </span>
          </button>
        ) : (
          <>
            <Link
              href={brandHref}
              onClick={onNavigate}
              aria-label="HomeBridge home"
              className="inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-base-content no-underline"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-content shadow-sm shadow-primary/25">
                <Icon name="homebridge" size={18} strokeWidth={2.1} />
              </span>
              {!collapsed && (
                <span>
                  Home<span className="text-primary">Bridge</span>
                </span>
              )}
            </Link>

            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Compress sidebar"
                aria-expanded={true}
                data-tip="Compress sidebar"
                className="tooltip tooltip-bottom grid size-8 shrink-0 place-items-center rounded-lg border border-base-content/10 text-base-content/60 transition-colors before:z-50 after:z-50 before:text-[11px] before:font-medium hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Icon name="chevrons-left" size={16} />
              </button>
            )}
          </>
        )}
      </div>

      {/* Navigation items */}
      <nav
        aria-label="Sidebar links"
        className={`flex-1 px-3 py-2 ${
          collapsed ? 'overflow-visible' : 'overflow-y-auto'
        }`}
      >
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
                  data-tip={collapsed ? item.label : undefined}
                  className={`relative flex min-h-10 items-center py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    collapsed
                      ? 'tooltip tooltip-right justify-center px-2 before:z-50 after:z-50 before:text-[11px] before:font-medium'
                      : 'gap-3 pl-4 pr-3'
                  } ${
                    active
                      ? 'rounded-l-none rounded-r-lg bg-primary/10 font-semibold text-primary'
                      : 'rounded-lg font-medium text-base-content/75 hover:bg-base-200 hover:text-base-content'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative grid size-5 shrink-0 place-items-center ${
                      active ? 'text-primary' : 'text-base-content/55'
                    }`}
                  >
                    {item.icon}
                    {collapsed && showBadge && (
                      <span className="absolute -right-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-amber-500 text-[9px] font-bold leading-none text-white">
                        {item.badge}
                      </span>
                    )}
                  </span>

                  {!collapsed && (
                    <>
                      <span className="min-w-0 flex-1 truncate">
                        {item.label}
                      </span>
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
                    </>
                  )}

                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 left-0 w-[3px] bg-primary"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer actions: Sign out */}
      <div className="mt-auto border-t border-base-content/10 p-3">
        <button
          type="button"
          onClick={() => void handleSignOut()}
          aria-label={collapsed ? signOutLabel : undefined}
          data-tip={collapsed ? signOutLabel : undefined}
          className={`flex min-h-10 w-full items-center rounded-lg py-2 text-left text-sm font-medium text-base-content/75 transition-colors hover:bg-error/10 hover:text-error focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            collapsed
              ? 'tooltip tooltip-right justify-center px-2 before:z-50 after:z-50 before:text-[11px] before:font-medium'
              : 'gap-3 px-3'
          }`}
        >
          <span className="grid size-5 shrink-0 place-items-center text-base-content/55">
            <Icon name="logout" size={17} />
          </span>
          {!collapsed && <span>{signOutLabel}</span>}
        </button>
      </div>
    </aside>
  );
}
