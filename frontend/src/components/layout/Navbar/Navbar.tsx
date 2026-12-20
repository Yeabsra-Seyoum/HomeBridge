'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useComparisonCount } from '@/lib/comparison-store';
import { Icon, type IconName } from '@/components/ui/Icon';
import { AppButton } from '@/components/Blocks/Button/AppButton';
import NotificationMenu from '@/components/Blocks/notifications/components/NotificationMenu';
import { ROLE_HOME } from '@/features/auth/lib/role-home';
import type { Role } from '@/types/auth';

type MenuKey = 'explore' | 'why' | 'profile';
type Theme = 'light' | 'dark';

export type NavbarUser = {
  name: string;
  avatarUrl?: string;
  role: Role | null;
};

type NavbarProps =
  | { user?: null; onLogout?: never }
  | { user: NavbarUser; onLogout: () => void | Promise<void> };

// Utility function to combine class names, filtering out falsy values.
const classes = (...values: Array<string | false | undefined>) =>
  values.filter(Boolean).join(' ');

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));
}

function MenuItem({
  href,
  icon,
  title,
  description,
  badge,
  onNavigate,
}: {
  href: string;
  icon: IconName;
  title: string;
  description: string;
  badge?: string;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      className="flex min-w-0 items-center gap-3.5 rounded-lg px-2.5 py-3 text-base-content no-underline transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      onClick={onNavigate}
    >
      <span className="grid size-6 shrink-0 place-items-center">
        <Icon name={icon} size={21} />
      </span>
      <span className="grid min-w-0 flex-1 gap-1">
        <span className="text-sm font-semibold leading-tight">{title}</span>
        <span className="text-[13px] leading-snug text-base-content/70">
          {description}
        </span>
      </span>
      {badge && (
        <span className="shrink-0 rounded-md bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
          {badge}
        </span>
      )}
    </Link>
  );
}

function ThemeButton({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="btn btn-ghost btn-circle h-11 min-h-0 w-11 shrink-0 border border-base-content/15 bg-transparent p-0 text-base-content shadow-none hover:border-primary/50 hover:bg-primary/10 hover:text-primary max-[520px]:h-10 max-[520px]:w-10"
      onClick={onToggle}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <Icon name={theme === 'light' ? 'sun' : 'moon'} size={19} />
    </button>
  );
}

const exploreItems = [
  {
    href: '/recommendations',
    icon: 'sparkles' as const,
    title: 'For You',
    description: 'Personalised property recommendations',
  },
  {
    href: '/compare',
    icon: 'compare' as const,
    title: 'Compare',
    description: 'Compare selected properties',
  },
  {
    href: '/saved',
    icon: 'saved' as const,
    title: 'Saved',
    description: 'View saved properties',
  },
];

const whyItems = [
  {
    href: '/about#our-story',
    icon: 'story' as const,
    title: 'Our Story',
    description: 'Learn about our mission',
  },
  {
    href: '/about#how-it-works',
    icon: 'workflow' as const,
    title: 'How It Works',
    description: 'Simple. Transparent. Secure.',
  },
  {
    href: '/about#trust-and-safety',
    icon: 'shield' as const,
    title: 'Trust & Safety',
    description: 'Your security is our priority',
  },
  {
    href: '/about#help-center',
    icon: 'help' as const,
    title: 'Help Center',
    description: 'Get support and answers',
  },
];

const primaryLinks = [
  { href: '/messages', label: 'Messages' },
  { href: '/contracts', label: 'My Contracts' },
  { href: '/payments', label: 'Payments' },
];

const DASHBOARD_DETAILS: Partial<
  Record<Role, { title: string; description: string }>
> = {
  ADMIN: {
    title: 'Back to Admin',
    description: 'Open the admin dashboard',
  },
  COMPANY: {
    title: 'Company Dashboard',
    description: 'Return to your company workspace',
  },
  AGENT: {
    title: 'Agent Dashboard',
    description: 'Return to your agent workspace',
  },
};

export default function Navbar({ user = null, onLogout }: NavbarProps) {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const headerRef = useRef<HTMLElement>(null);
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('light');
  const compareCount = useComparisonCount();
  const dashboardRole = user?.role;
  const dashboardDetails = dashboardRole
    ? DASHBOARD_DETAILS[dashboardRole]
    : undefined;
  const dashboard =
    dashboardRole && dashboardDetails
      ? {
          href: ROLE_HOME[dashboardRole],
          ...dashboardDetails,
        }
      : null;

  useEffect(() => {
    const applyTheme = (nextTheme: Theme) => {
      document.documentElement.dataset.theme = nextTheme;
      setTheme(nextTheme);
    };

    let savedTheme: string | null = null;
    try {
      savedTheme = window.localStorage.getItem('homebridge-theme');
    } catch {
      // Storage can be unavailable in restricted browser contexts.
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    applyTheme(
      savedTheme === 'light' || savedTheme === 'dark'
        ? savedTheme
        : media.matches
          ? 'dark'
          : 'light',
    );

    const onSystemThemeChange = (event: MediaQueryListEvent) => {
      try {
        if (window.localStorage.getItem('homebridge-theme')) return;
      } catch {
        // Follow the system preference if storage is unavailable.
      }
      applyTheme(event.matches ? 'dark' : 'light');
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'homebridge-theme') return;
      if (event.newValue === 'dark' || event.newValue === 'light')
        applyTheme(event.newValue);
      else applyTheme(media.matches ? 'dark' : 'light');
    };

    const onThemeSettingsChange = () => {
      let selectedTheme: string | null = null;
      try { selectedTheme = window.localStorage.getItem('homebridge-theme'); } catch {}
      applyTheme(
        selectedTheme === 'light' || selectedTheme === 'dark'
          ? selectedTheme
          : media.matches ? 'dark' : 'light',
      );
    };

    media.addEventListener('change', onSystemThemeChange);
    window.addEventListener('storage', onStorage);
    window.addEventListener('homebridge:theme-change', onThemeSettingsChange);
    return () => {
      media.removeEventListener('change', onSystemThemeChange);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('homebridge:theme-change', onThemeSettingsChange);
    };
  }, []);

  useEffect(() => {
    if (!openMenu && !mobileOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, openMenu]);

  const closeMenus = () => {
    setOpenMenu(null);
    setMobileOpen(false);
  };

  const toggleTheme = () => {
    const nextTheme: Theme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = nextTheme;
    setTheme(nextTheme);
    try {
      window.localStorage.setItem('homebridge-theme', nextTheme);
    } catch {
      // The current session still changes theme when storage is unavailable.
    }
  };

  const renderDropdown = (
    menu: 'explore' | 'why',
    visible: boolean,
    mobile = false,
  ) => {
    const items =
      menu === 'explore'
        ? exploreItems.filter((item) => user || item.href !== '/saved')
        : whyItems;
    return (
      <div
        className={classes(
          'card bg-base-100 z-50 grid gap-0.5 border border-base-content/10 p-3 shadow-xl transition-[opacity,transform,visibility] duration-150 motion-reduce:transition-none',
          menu === 'why' ? 'w-[330px]' : 'w-[310px]',
          mobile
            ? 'static w-full border-0 bg-transparent p-0 shadow-none transition-none'
            : 'absolute top-full left-[-19px]',
          visible
            ? 'visible translate-y-0 opacity-100'
            : 'pointer-events-none invisible -translate-y-1 opacity-0',
        )}
        aria-hidden={!visible}
      >
        {items.map((item) => (
          <MenuItem
            key={item.title}
            {...item}
            badge={item.title === 'Compare' ? `${compareCount}/4` : undefined}
            onNavigate={closeMenus}
          />
        ))}
      </div>
    );
  };

  const renderDesktopDropdown = (menu: 'explore' | 'why', label: string) => {
    const activeRoutes =
      menu === 'explore'
        ? ['/recommendations', '/saved', '/compare']
        : ['/about'];
    const active = activeRoutes.some((route) => isActive(pathname, route));
    const expanded = openMenu === menu;

    return (
      <div
        className="relative flex items-stretch"
        onMouseEnter={() => setOpenMenu(menu)}
        onMouseLeave={() =>
          setOpenMenu((current) => (current === menu ? null : current))
        }
      >
        <button
          type="button"
          className={classes(
            'btn btn-ghost relative h-full min-h-0 gap-2.5 rounded-none border-0 bg-transparent px-px text-[15px] font-medium text-base-content shadow-none transition-colors hover:bg-transparent hover:text-[var(--color-brand-500)] after:absolute after:inset-x-[-11px] after:bottom-0 after:h-0.5 after:scale-x-[.72] after:bg-[var(--color-brand-500)] after:opacity-0 after:transition-all after:duration-150 max-[1160px]:text-[13px] max-[1160px]:gap-1.5',
            active || expanded
              ? 'text-[var(--color-brand-500)] after:scale-x-100 after:opacity-100'
              : '',
          )}
          aria-expanded={expanded}
          aria-haspopup="true"
          onClick={() => setOpenMenu(menu)}
        >
          <span>{label}</span>
          <span
            className={classes(
              'transition-transform duration-150',
              expanded ? 'rotate-180' : '',
            )}
          >
            <Icon name="chevron" size={15} />
          </span>
        </button>
        {renderDropdown(menu, expanded)}
      </div>
    );
  };

  const linkClass = (href: string) =>
    classes(
      'btn btn-ghost relative h-full min-h-0 rounded-none border-0 bg-transparent px-px text-[15px] font-medium text-base-content shadow-none transition-colors hover:bg-transparent hover:text-[var(--color-brand-500)] after:absolute after:inset-x-[-11px] after:bottom-0 after:h-0.5 after:scale-x-[.72] after:bg-[var(--color-brand-500)] after:opacity-0 after:transition-all after:duration-150 max-[1160px]:text-[13px]',
      isActive(pathname, href)
        ? 'text-[var(--color-brand-500)] after:scale-x-100 after:opacity-100'
        : '',
    );

  return (
    <header ref={headerRef} className="relative z-50 flow-root">
      <div
        // On the home page the navbar floats on the hero photo as a dark,
        // see-through bar. The dark theme turns its text white.
        data-theme={isHome ? 'dark' : undefined}
        className={classes(
          'mx-auto my-4 flex h-[78px] w-[calc(100%-32px)] max-w-[1500px] items-center rounded-[15px] px-8 text-base-content transition-colors max-[1160px]:px-3 max-[940px]:h-[70px] max-[940px]:justify-between max-[940px]:px-5 max-[520px]:my-[10px] max-[520px]:grid max-[520px]:h-16 max-[520px]:w-[calc(100%-20px)] max-[520px]:grid-cols-[40px_minmax(0,1fr)_auto] max-[520px]:gap-1 max-[520px]:rounded-xl max-[520px]:px-3 max-[360px]:grid-cols-[36px_minmax(0,1fr)_auto] max-[360px]:px-2',
          isHome
            ? 'border border-white/15 bg-gray-950/35 backdrop-blur-md'
            : 'border border-base-content/10 bg-base-100 shadow-[0_5px_18px_color-mix(in_srgb,var(--color-base-content)_7%,transparent)]',
        )}
      >
        <button
          type="button"
          className="btn btn-ghost btn-square hidden h-[42px] min-h-0 w-[42px] rounded-[9px] border-0 bg-transparent p-0 text-base-content shadow-none hover:bg-primary/10 hover:text-primary max-[940px]:inline-flex max-[767px]:hidden"
          aria-label={
            mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
          }
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((current) => !current)}
        >
          <Icon name={mobileOpen ? 'close' : 'menu'} size={22} />
        </button>

        <Link
          href="/"
          className="inline-flex w-fit shrink-0 basis-[225px] items-center whitespace-nowrap text-[29px] font-extrabold leading-none tracking-[-1.35px] text-base-content no-underline max-[1160px]:basis-[145px] max-[1160px]:text-[24px] max-[940px]:basis-auto max-[940px]:text-[26px] max-[767px]:col-start-1 max-[767px]:justify-self-start max-[767px]:text-[23px] max-[767px]:tracking-[-1.1px] max-[360px]:text-[20px]"
          onClick={closeMenus}
          aria-label="HomeBridge home"
        >
          <span>Home</span>
          <span className="text-[var(--color-brand-500)]">Bridge</span>
        </Link>

        <nav
          className="flex h-full min-w-0 flex-1 items-stretch justify-center gap-[clamp(10px,1.2vw,22px)] max-[1160px]:gap-1.5 max-[940px]:hidden"
          aria-label="Main navigation"
        >
          {renderDesktopDropdown('explore', 'Explore')}
          <Link
            href="/listings"
            className={linkClass('/listings')}
            aria-current={isActive(pathname, '/listings') ? 'page' : undefined}
            onClick={closeMenus}
          >
            Browse Listings
          </Link>
          {/* Messages, My Contracts, Payments — only for signed-in users */}
          {user && primaryLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={linkClass(href)}
              aria-current={isActive(pathname, href) ? 'page' : undefined}
              onClick={closeMenus}
            >
              {label}
            </Link>
          ))}
          {renderDesktopDropdown('why', 'Why HomeBridge')}
        </nav>

        <div className="flex shrink-0 basis-[225px] items-center justify-end gap-[18px] self-stretch max-[1160px]:basis-auto max-[1160px]:gap-2 max-[940px]:gap-[13px] max-[767px]:col-start-2 max-[767px]:justify-self-end max-[767px]:gap-2">
          <ThemeButton theme={theme} onToggle={toggleTheme} />
          {/* Notifications — only for signed-in users */}
          {user && <NotificationMenu />}
          {!user && (
            <Link
              href="/login"
              className="hidden whitespace-nowrap text-xs font-semibold text-base-content no-underline hover:text-primary max-[767px]:inline-flex"
              onClick={closeMenus}
            >
              Sign in
            </Link>
          )}
          <div className="flex items-center max-[767px]:hidden">
          {user ? (
            <div
              className="relative flex h-full items-center"
              onMouseEnter={() => setOpenMenu('profile')}
              onMouseLeave={() =>
                setOpenMenu((current) =>
                  current === 'profile' ? null : current,
                )
              }
            >
              <button
                type="button"
                className="btn btn-ghost h-auto min-h-0 gap-2.5 border-0 bg-transparent p-0 text-base-content shadow-none hover:bg-transparent hover:text-primary"
                aria-label={`Open ${user.name}'s account menu`}
                aria-expanded={openMenu === 'profile'}
                aria-haspopup="true"
                onClick={() => setOpenMenu('profile')}
              >
                {user.avatarUrl ? (
                  // The profile image is supplied by the existing auth integration.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className="size-[42px] rounded-full border border-base-content/15 object-cover"
                    src={user.avatarUrl}
                    alt="User profile image"
                  />
                ) : (
                  <span className="grid size-[42px] place-items-center rounded-full border border-base-content/15 bg-base-200 text-[13px] font-bold text-base-content">
                    {initials(user.name)}
                  </span>
                )}
                <Icon name="chevron" size={15} />
              </button>
              <div
                className={classes(
                  'card bg-base-100 absolute top-full right-[-10px] z-50 grid w-[292px] gap-0.5 border border-base-content/10 p-3 shadow-xl transition-[opacity,transform,visibility] duration-150 motion-reduce:transition-none',
                  openMenu === 'profile'
                    ? 'visible translate-y-0 opacity-100'
                    : 'pointer-events-none invisible -translate-y-1 opacity-0',
                )}
                aria-hidden={openMenu !== 'profile'}
              >
                <div className="border-b border-base-content/10 px-2.5 pb-3 pt-1 text-[13px] font-semibold">
                  {user.name}
                </div>
                {/* <MenuItem
                  href="/profile"
                  icon="user"
                  title="Profile"
                  description="Manage your profile"
                  onNavigate={closeMenus}
                /> */}
                {dashboard && (
                  <MenuItem
                    {...dashboard}
                    icon="building"
                    onNavigate={closeMenus}
                  />
                )}
                <MenuItem
                  href="/settings"
                  icon="settings"
                  title="Settings"
                  description="Account preferences"
                  onNavigate={closeMenus}
                />
                {onLogout && (
                  <button
                    type="button"
                    className="flex w-full items-center gap-3.5 rounded-lg border-0 border-t border-base-content/10 bg-transparent px-2.5 py-3 pt-4 text-left text-base-content hover:bg-primary/10"
                    onClick={() => {
                      closeMenus();
                      void onLogout();
                    }}
                  >
                    <span className="grid size-6 shrink-0 place-items-center">
                      <Icon name="logout" size={21} />
                    </span>
                    <span className="grid gap-1">
                      <span className="text-sm font-semibold leading-tight">
                        Logout
                      </span>
                      <span className="text-[13px] leading-snug text-base-content/70">
                        Sign out of your account
                      </span>
                    </span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4 whitespace-nowrap max-[520px]:gap-2 max-[360px]:gap-0">
              <Link
                href="/login"
                className="text-sm font-semibold text-base-content no-underline hover:text-primary max-[520px]:text-[13px] max-[360px]:hidden"
                onClick={closeMenus}
              >
                Sign in
              </Link>
              <Link
                href="/register/buyer"
                className="btn btn-primary h-[42px] min-h-0 rounded-lg px-[18px] text-sm font-semibold no-underline shadow-none max-[520px]:h-[38px] max-[520px]:px-2.5 max-[520px]:text-[13px] max-[360px]:h-9 max-[360px]:px-2 max-[360px]:text-xs"
                onClick={closeMenus}
              >
                Register
              </Link>
            </div>
          )}
          </div>
        </div>
      </div>

      {mobileOpen && (
        <nav
          className="card bg-base-100 absolute top-[calc(100%-16px)] right-4 left-4 z-50 grid max-h-[min(78vh,680px)] gap-0.5 overflow-y-auto rounded-[14px] border border-base-content/10 p-3 text-base-content shadow-xl max-[520px]:top-[calc(100%-10px)] max-[520px]:right-[10px] max-[520px]:left-[10px]"
          aria-label="Mobile navigation"
        >
          <button
            type="button"
            className="btn btn-ghost flex min-h-[45px] w-full justify-between rounded-lg border-0 bg-transparent px-3 text-left text-sm font-medium text-base-content shadow-none hover:bg-primary/10 hover:text-primary"
            aria-expanded={openMenu === 'explore'}
            onClick={() =>
              setOpenMenu((current) =>
                current === 'explore' ? null : 'explore',
              )
            }
          >
            Explore <Icon name="chevron" size={16} />
          </button>
          {openMenu === 'explore' && (
            <div className="grid gap-0.5 py-1 pl-2">
              {renderDropdown('explore', true, true)}
            </div>
          )}
          <Link
            href="/listings"
            className="flex min-h-[45px] items-center rounded-lg px-3 text-sm font-medium text-base-content no-underline hover:bg-primary/10 hover:text-primary"
            aria-current={isActive(pathname, '/listings') ? 'page' : undefined}
            onClick={closeMenus}
          >
            Browse Listings
          </Link>

          {/* Messages, My Contracts, Payments — only for signed-in users */}
          {user && primaryLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-[45px] items-center rounded-lg px-3 text-sm font-medium text-base-content no-underline hover:bg-primary/10 hover:text-primary"
              onClick={closeMenus}
            >
              {label}
            </Link>
          ))}

          <button
            type="button"
            className="btn btn-ghost flex min-h-[45px] w-full justify-between rounded-lg border-0 bg-transparent px-3 text-left text-sm font-medium text-base-content shadow-none hover:bg-primary/10 hover:text-primary"
            aria-expanded={openMenu === 'why'}
            onClick={() =>
              setOpenMenu((current) => (current === 'why' ? null : 'why'))
            }
          >
            Why HomeBridge <Icon name="chevron" size={16} />
          </button>
          {openMenu === 'why' && (
            <div className="grid gap-0.5 py-1 pl-2">
              {renderDropdown('why', true, true)}
            </div>
          )}

          {user ? (
            <>
              <div className="mt-2 border-t border-base-content/10 px-3 pb-1 pt-3 text-[13px] font-semibold">
                {user.name}
              </div>
              {dashboard && (
                <Link
                  href={dashboard.href}
                  className="flex min-h-[45px] items-center rounded-lg px-3 text-sm font-semibold text-base-content no-underline hover:bg-primary/10"
                  onClick={closeMenus}
                >
                  {dashboard.title}
                </Link>
              )}
              <Link
                href="/profile"
                className="flex min-h-[45px] items-center rounded-lg px-3 text-sm text-base-content no-underline hover:bg-primary/10"
                onClick={closeMenus}
              >
                Profile
              </Link>
              <Link
                href="/settings"
                className="flex min-h-[45px] items-center rounded-lg px-3 text-sm text-base-content no-underline hover:bg-primary/10"
                onClick={closeMenus}
              >
                Settings
              </Link>
              {onLogout && (
                <button
                  type="button"
                  className="flex min-h-[45px] items-center rounded-lg border-0 bg-transparent px-3 text-left text-sm text-base-content hover:bg-primary/10"
                  onClick={() => {
                    closeMenus();
                    void onLogout();
                  }}
                >
                  Logout
                </button>
              )}
            </>
          ) : (
            <div className="mt-2 flex gap-3 border-t border-base-content/10 px-2 pt-3">
              <Link
                href="/login"
                className="self-center text-sm font-semibold text-base-content no-underline hover:text-primary"
                onClick={closeMenus}
              >
                Sign in
              </Link>
              <Link
                href="/register/buyer"
                className="btn btn-primary h-[38px] min-h-0 rounded-lg px-3 text-[13px] font-semibold no-underline shadow-none"
                onClick={closeMenus}
              >
                Register
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
