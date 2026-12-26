import Link from 'next/link';
import {
  Bell, ChevronRight, CreditCard, FileText, LockKeyhole, SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

const accountLinks = [
  { label: 'Home preferences', href: '/settings?section=preferences&from=profile', Icon: SlidersHorizontal },
  { label: 'Notifications', href: '/settings?section=notifications&from=profile', Icon: Bell },
  { label: 'Contracts', href: '/contracts', Icon: FileText },
  { label: 'Payments', href: '/payments', Icon: CreditCard },
  { label: 'Password and security', href: '/settings?section=security&from=profile', Icon: LockKeyhole },
  { label: 'Appearance', href: '/settings?section=appearance&from=profile', Icon: Sparkles },
];

export default function MobileAccountPage() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 pb-6 pt-1 text-base-content">
      <h1 className="mb-3 text-xl font-bold">Account and Settings</h1>
      <Link href="/settings?section=profile&from=profile" className="flex items-center gap-3 rounded-2xl border border-base-content/10 bg-base-100 p-3 no-underline shadow-sm">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-content">ST</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-base-content">Selam Tesfaye</span>
          <span className="block text-xs text-base-content/60">Profile 70% complete</span>
        </span>
        <ChevronRight size={17} className="text-base-content/60" />
      </Link>
      <nav aria-label="Account settings" className="mt-3 overflow-hidden rounded-2xl border border-base-content/10 bg-base-100">
        {accountLinks.map(({ label, href, Icon }) => (
          <Link key={label} href={href} className="flex min-h-12 items-center gap-3 border-b border-base-content/10 px-3.5 text-[13px] text-base-content no-underline last:border-0 hover:bg-base-200">
            <Icon size={17} className="shrink-0 text-base-content/70" />
            <span className="flex-1">{label}</span>
            <ChevronRight size={16} className="text-base-content/60" />
          </Link>
        ))}
      </nav>
    </main>
  );
}
