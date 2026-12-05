'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Bell, CalendarCheck, CircleDollarSign, FileSignature, Sparkles } from 'lucide-react';
import { AppBox } from '@/components/Blocks/Box';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
type Kind = 'contract' | 'viewing' | 'matches' | 'payment';
type NotificationItem = { id: string; kind: Kind; title: string; description: string; time: string; unread: boolean };
const PREVIEW_NOTIFICATIONS: NotificationItem[] = [
  { id: 'contract', kind: 'contract', title: 'Contract ready to sign', description: 'Dawit sent a contract for 3-Bed, Bole', time: '2m', unread: true },
  { id: 'viewing', kind: 'viewing', title: 'Viewing confirmed', description: 'Sat, 6 Dec at 10:00', time: '1h', unread: true },
  { id: 'matches', kind: 'matches', title: '5 new matches', description: 'Homes in Bole under ETB 50k', time: '3h', unread: true },
  { id: 'payment', kind: 'payment', title: 'Payment received', description: 'ETB 38,000 rent · Sarbet', time: '1d', unread: false },
];
const KIND_STYLE: Record<Kind, { icon: typeof Bell; classes: string }> = {
  contract: { icon: FileSignature, classes: 'bg-warning/10 text-warning' },
  viewing: { icon: CalendarCheck, classes: 'bg-primary/10 text-primary' },
  matches: { icon: Sparkles, classes: 'bg-secondary/10 text-secondary' },
  payment: { icon: CircleDollarSign, classes: 'bg-success/10 text-success' },
};

export default function NotificationMenu() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(PREVIEW_NOTIFICATIONS);
  const rootRef = useRef<HTMLDivElement>(null);
  const unreadCount = items.filter((item) => item.unread).length;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('pointerdown', onPointerDown); document.removeEventListener('keydown', onKeyDown); };
  }, [open]);

  function markAllRead() { setItems((current) => current.map((item) => ({ ...item, unread: false }))); }
  function markRead(id: string) { setItems((current) => current.map((item) => item.id === id ? { ...item, unread: false } : item)); }

  return <div ref={rootRef} className="relative flex h-full items-center">
    <button type="button" className="btn btn-ghost btn-circle relative h-11 min-h-0 w-11 shrink-0 border border-base-content/15 bg-transparent p-0 text-base-content shadow-none hover:border-primary/50 hover:bg-primary/10 hover:text-primary max-[520px]:h-10 max-[520px]:w-10" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((value) => !value)}>
      <Bell size={18} />{unreadCount > 0 && <span aria-label={`${unreadCount} unread notifications`} className="absolute right-0.5 top-0.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-bold leading-none text-primary-content">{unreadCount}</span>}
    </button>
    <div role="dialog" aria-label="Notifications" aria-hidden={!open} className={`absolute right-0 top-[calc(100%+10px)] z-[70] w-[min(340px,calc(100vw-24px))] transition-[opacity,transform,visibility] max-[767px]:fixed max-[767px]:right-3 max-[767px]:left-3 max-[767px]:top-[96px] max-[767px]:w-auto max-[520px]:top-[84px] ${open ? 'visible translate-y-0 opacity-100' : 'pointer-events-none invisible -translate-y-1 opacity-0'}`}>
      <AppBox bordered radius="xl" padding={0} className="overflow-hidden border-base-content/10 bg-base-100 shadow-xl">
        <header className="flex items-center justify-between border-b border-base-content/10 px-3.5 py-3"><h2 className="text-xs font-bold">Notifications</h2><button type="button" disabled={!unreadCount} onClick={markAllRead} className="text-[10px] font-semibold text-primary disabled:text-base-content/35">Mark all read</button></header>
        {items.length ? <ul>{items.map((item) => {
          const { icon: ItemIcon, classes } = KIND_STYLE[item.kind];
          return <li key={item.id}><button type="button" onClick={() => markRead(item.id)} className={`flex w-full items-start gap-2.5 border-b border-base-content/5 px-3 py-2.5 text-left hover:bg-base-200 ${item.unread ? 'bg-primary/[0.025]' : ''}`}>
            <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-md ${classes}`}><ItemIcon size={14} /></span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="truncate text-[10px] font-semibold">{item.title}</span><span className="shrink-0 text-[9px] text-base-content/45">{item.time}</span></span><span className="mt-0.5 block truncate text-[9px] text-base-content/60">{item.description}</span></span>{item.unread && <span aria-label="Unread" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />}
          </button></li>;
        })}</ul> : <AppEmptyState icon={<BadgeCheck size={18} />} title="All caught up" description="New updates will appear here." className="min-h-40" />}
        <Link href="/settings?section=notifications&from=profile" onClick={() => { setOpen(false); window.dispatchEvent(new CustomEvent('homebridge:settings-section', { detail: { section: 'notifications', from: 'profile' } })); }} className="block px-3 py-2.5 text-center text-[10px] font-semibold text-primary hover:bg-base-200">View notification settings</Link>
      </AppBox>
   
    </div>
  </div>;
}
