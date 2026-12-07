'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from '@/components/ui/Icon';

const tabs: Array<{ href: string; label: string; icon: IconName }> = [
  { href: '/recommendations', label: 'For You', icon: 'sparkles' },
  { href: '/listings', label: 'Explore', icon: 'search' },
  { href: '/saved', label: 'Saved', icon: 'saved' },
  { href: '/messages', label: 'Messages', icon: 'messages' },
  { href: '/profile', label: 'Account', icon: 'user' },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function BottomBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 hidden border-t border-base-content/10 bg-base-100 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_color-mix(in_srgb,var(--color-base-content)_6%,transparent)] max-[767px]:block"
    >
      <ul className="mx-auto grid h-[62px] max-w-lg grid-cols-5 list-none items-center p-0">
        {tabs.map(({ href, label, icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="h-full">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-0.5 px-1 text-[10px] leading-tight no-underline transition-colors ${active ? 'font-semibold text-primary' : 'text-base-content/55 hover:text-primary'}`}
              >
                <span className="relative grid size-6 place-items-center">
                  <Icon name={icon} size={19} />
                  {label === 'Messages' && (
                    <span
                      aria-label="2 unread messages"
                      className="absolute -right-1 -top-0.5 grid size-[13px] place-items-center rounded-full border border-base-100 bg-error text-[8px] font-bold leading-none text-white"
                    >
                      2
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
