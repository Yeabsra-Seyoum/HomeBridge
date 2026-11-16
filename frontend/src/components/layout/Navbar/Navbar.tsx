'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './Navbar.module.css';
import { useComparisonCount } from '@/lib/comparison-store';

type MenuKey = 'explore' | 'why' | 'profile';
type Theme = 'light' | 'dark';

export type NavbarUser = {
  name: string;
  avatarUrl?: string;
};

type NavbarProps =
  | { user?: null; onLogout?: never }
  | { user: NavbarUser; onLogout: () => void | Promise<void> };

type IconName =
  | 'search'
  | 'filters'
  | 'saved'
  | 'compare'
  | 'story'
  | 'workflow'
  | 'shield'
  | 'help'
  | 'user'
  | 'settings'
  | 'logout'
  | 'sun'
  | 'moon'
  | 'chevron'
  | 'menu'
  | 'close';

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    filters: <><path d="M4 7h9m4 0h3M4 17h3m4 0h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
    saved: <path d="M20.8 8.6c0 4.4-8.8 10-8.8 10s-8.8-5.6-8.8-10a4.6 4.6 0 0 1 8.8-1.8 4.6 4.6 0 0 1 8.8 1.8Z" />,
    compare: <><path d="M12 3v18M5 7h14M7 7l-4 8h8L7 7Zm10 0-4 8h8l-4-8ZM4 21h16" /></>,
    story: <><path d="M4 21V7l4-3v17M8 8h12v13H8" /><path d="M12 12h1m3 0h1m-5 4h1m3 0h1" /></>,
    workflow: <><circle cx="6" cy="6" r="2" /><circle cx="18" cy="6" r="2" /><circle cx="12" cy="18" r="2" /><path d="M8 6h6a4 4 0 0 1 4 4v0M8 7.5l2.5 7" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9a2.5 2.5 0 1 1 4.4 1.6c-1 1.1-2 1.3-2 3m0 3h.01" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1-.1 1.9Z" transform="translate(-1 -1)" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    moon: <path d="M20.8 14.2A8.8 8.8 0 0 1 9.8 3.2 8.9 8.9 0 1 0 20.8 14.2Z" />,
    chevron: <path d="m6 9 6 6 6-6" />,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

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
    <Link href={href} className={styles.menuItem} onClick={onNavigate}>
      <span className={styles.menuIcon}><Icon name={icon} size={21} /></span>
      <span className={styles.menuCopy}>
        <span className={styles.menuTitle}>{title}</span>
        <span className={styles.menuDescription}>{description}</span>
      </span>
      {badge && <span className={styles.compareBadge}>{badge}</span>}
    </Link>
  );
}

function ThemeButton({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  return (
    <button
      type="button"
      className={`btn btn-ghost btn-circle ${styles.themeButton}`}
      onClick={onToggle}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <Icon name={theme === 'light' ? 'sun' : 'moon'} size={19} />
    </button>
  );
}

export default function Navbar({ user = null, onLogout }: NavbarProps) {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('light');
  const compareCount = useComparisonCount();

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
    applyTheme(savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : media.matches ? 'dark' : 'light');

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
      if (event.newValue === 'dark' || event.newValue === 'light') applyTheme(event.newValue);
      else applyTheme(media.matches ? 'dark' : 'light');
    };

    media.addEventListener('change', onSystemThemeChange);
    window.addEventListener('storage', onStorage);
    return () => {
      media.removeEventListener('change', onSystemThemeChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    if (!openMenu && !mobileOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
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

  const exploreItems = [
    { href: '/listings', icon: 'search' as const, title: 'Browse Listings', description: 'Search and discover properties' },
    { href: '/listings?filters=open', icon: 'filters' as const, title: 'Filters', description: 'Refine your search' },
    { href: '/saved', icon: 'saved' as const, title: 'Saved', description: 'View saved properties' },
    { href: '/compare', icon: 'compare' as const, title: 'Compare', description: 'Compare selected properties', badge: `${compareCount}/4` },
  ];

  const whyItems = [
    { href: '/about', icon: 'story' as const, title: 'Our Story', description: 'Learn about our mission' },
    { href: '/how-it-works', icon: 'workflow' as const, title: 'How It Works', description: 'Simple. Transparent. Secure.' },
    { href: '/trust-and-safety', icon: 'shield' as const, title: 'Trust & Safety', description: 'Your security is our priority' },
    { href: '/help', icon: 'help' as const, title: 'Help Center', description: 'Get support and answers' },
  ];

  const toggleMenu = (menu: MenuKey) => setOpenMenu((current) => current === menu ? null : menu);

  const renderDropdown = (menu: 'explore' | 'why') => {
    const items = menu === 'explore' ? exploreItems : whyItems;
    return (
      <div className={`card bg-base-100 ${styles.dropdownPanel} ${menu === 'why' ? styles.whyPanel : ''}`}>
        {items.map((item) => (
          <MenuItem key={item.title} {...item} onNavigate={closeMenus} />
        ))}
      </div>
    );
  };

  const renderDesktopDropdown = (menu: 'explore' | 'why', label: string) => {
    const active = menu === 'explore'
      ? ['/listings', '/saved', '/compare'].some((route) => isActive(pathname, route))
      : ['/about', '/how-it-works', '/trust-and-safety', '/help'].some((route) => isActive(pathname, route));

    return (
      <div
        className={`${styles.navDropdown} ${active || openMenu === menu ? styles.navDropdownActive : ''}`}
        onMouseEnter={() => setOpenMenu(menu)}
        onMouseLeave={() => setOpenMenu((current) => current === menu ? null : current)}
      >
        <button
          type="button"
          className={`btn btn-ghost ${styles.navTrigger}`}
          aria-expanded={openMenu === menu}
          aria-haspopup="true"
          onClick={() => setOpenMenu(menu)}
        >
          <span>{label}</span>
          <Icon name="chevron" size={15} />
        </button>
        {openMenu === menu && renderDropdown(menu)}
      </div>
    );
  };

  const primaryLinks = [
    { href: '/recommendations', label: 'For You' },
    { href: '/messages', label: 'Messages' },
    { href: '/contracts', label: 'My Contracts' },
    { href: '/payments', label: 'Payments' },
  ];

  return (
    <header className={styles.header} ref={headerRef}>
      <div className={styles.bar}>
        <button
          type="button"
          className={`btn btn-ghost btn-square ${styles.mobileToggle}`}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((current) => !current)}
        >
          <Icon name={mobileOpen ? 'close' : 'menu'} size={22} />
        </button>

        <Link href="/" className={styles.wordmark} onClick={closeMenus} aria-label="HomeBridge home">
          <span>Home</span><span className={styles.brand}>Bridge</span>
        </Link>

        <nav className={styles.desktopNav} aria-label="Main navigation">
          {renderDesktopDropdown('explore', 'Explore')}
          {primaryLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`${styles.navLink} ${isActive(pathname, href) ? styles.navLinkActive : ''}`}
              aria-current={isActive(pathname, href) ? 'page' : undefined}
              onClick={closeMenus}
            >
              {label}
            </Link>
          ))}
          {renderDesktopDropdown('why', 'Why HomeBridge')}
        </nav>

        <div className={styles.actions}>
          <ThemeButton theme={theme} onToggle={toggleTheme} />
          {user ? (
            <div
              className={`${styles.navDropdown} ${styles.profileDropdown}`}
              onMouseEnter={() => setOpenMenu('profile')}
              onMouseLeave={() => setOpenMenu((current) => current === 'profile' ? null : current)}
            >
              <button
                type="button"
                className={`btn btn-ghost ${styles.profileTrigger}`}
                aria-label={`Open ${user.name}'s account menu`}
                aria-expanded={openMenu === 'profile'}
                aria-haspopup="true"
                onClick={() => setOpenMenu('profile')}
              >
                {user.avatarUrl ? (
                  // The profile image is supplied by the existing auth integration.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className={styles.avatar} src={user.avatarUrl} alt="" />
                ) : (
                  <span className={styles.avatarFallback}>{initials(user.name)}</span>
                )}
                <Icon name="chevron" size={15} />
              </button>
              {openMenu === 'profile' && (
                <div className={`card bg-base-100 ${styles.dropdownPanel} ${styles.profilePanel}`}>
                  <div className={styles.profileIdentity}>{user.name}</div>
                  <MenuItem href="/profile" icon="user" title="Profile" description="Manage your profile" onNavigate={closeMenus} />
                  <MenuItem href="/settings" icon="settings" title="Settings" description="Account preferences" onNavigate={closeMenus} />
                  {onLogout && (
                    <button
                      type="button"
                      className={`${styles.menuItem} ${styles.logoutItem}`}
                      onClick={() => { closeMenus(); void onLogout(); }}
                    >
                      <span className={styles.menuIcon}><Icon name="logout" size={21} /></span>
                      <span className={styles.menuCopy}>
                        <span className={styles.menuTitle}>Logout</span>
                        <span className={styles.menuDescription}>Sign out of your account</span>
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className={styles.authActions}>
              <Link href="/login" className={styles.signIn} onClick={closeMenus}>Sign in</Link>
              <Link href="/register/buyer" className={`btn btn-primary ${styles.register}`} onClick={closeMenus}>Register</Link>
            </div>
          )}
        </div>
      </div>

      {mobileOpen && (
        <nav className={`card bg-base-100 ${styles.mobilePanel}`} aria-label="Mobile navigation">
          <button
            type="button"
            className={styles.mobileSectionTrigger}
            aria-expanded={openMenu === 'explore'}
            onClick={() => toggleMenu('explore')}
          >
            Explore <Icon name="chevron" size={16} />
          </button>
          {openMenu === 'explore' && <div className={styles.mobileSubmenu}>{renderDropdown('explore')}</div>}

          {primaryLinks.map(({ href, label }) => (
            <Link key={href} href={href} className={styles.mobileLink} onClick={closeMenus}>{label}</Link>
          ))}

          <button
            type="button"
            className={styles.mobileSectionTrigger}
            aria-expanded={openMenu === 'why'}
            onClick={() => toggleMenu('why')}
          >
            Why HomeBridge <Icon name="chevron" size={16} />
          </button>
          {openMenu === 'why' && <div className={styles.mobileSubmenu}>{renderDropdown('why')}</div>}

          {user ? (
            <>
              <div className={styles.mobileUser}>{user.name}</div>
              <Link href="/profile" className={styles.mobileLink} onClick={closeMenus}>Profile</Link>
              <Link href="/settings" className={styles.mobileLink} onClick={closeMenus}>Settings</Link>
              {onLogout && <button type="button" className={styles.mobileLink} onClick={() => { closeMenus(); void onLogout(); }}>Logout</button>}
            </>
          ) : (
            <div className={styles.mobileAuthActions}>
              <Link href="/login" className={styles.signIn} onClick={closeMenus}>Sign in</Link>
              <Link href="/register/buyer" className={`btn btn-primary ${styles.register}`} onClick={closeMenus}>Register</Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
