'use client';

import { Bell, LockKeyhole, LogOut, Palette, SlidersHorizontal, UserRound } from 'lucide-react';

export type SettingsSection = 'profile' | 'preferences' | 'notifications' | 'security' | 'appearance';

const ITEMS: { id: SettingsSection; label: string; icon: typeof UserRound }[] = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'preferences', label: 'Home preferences', icon: SlidersHorizontal },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Password and security', icon: LockKeyhole },
  { id: 'appearance', label: 'Appearance', icon: Palette },
];

export default function SidebarSetting({ active, onChange }: { active: SettingsSection; onChange: (section: SettingsSection) => void }) {
  return <aside aria-label="Settings navigation" className="h-fit rounded-xl border border-base-content/10 bg-base-100 p-2.5 shadow-sm">
    <nav className="grid gap-1">{ITEMS.map(({ id, label, icon: ItemIcon }) => <button key={id} type="button" onClick={() => onChange(id)} aria-current={active === id ? 'page' : undefined} className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors ${active === id ? 'bg-primary/10 font-semibold text-primary' : 'text-base-content/80 hover:bg-base-200'}`}><ItemIcon size={16} />{label}</button>)}</nav>
    <div className="my-2 border-t border-base-content/10" />
    <button type="button" disabled className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-error/50"><LogOut size={16} />Log out</button>
  </aside>;
}
