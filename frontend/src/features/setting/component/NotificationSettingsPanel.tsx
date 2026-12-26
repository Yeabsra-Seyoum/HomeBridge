'use client';

import { useState } from 'react';
import { AppBox } from '@/components/Blocks/Box';
import { AppSwitch } from '@/components/Blocks/Switch';
import { useHasHydrated } from '@/features/recommendations/lib/preferences-store';

const STORAGE_KEY = 'homebridge:notification-settings';
const ROWS = [
  { id: 'messages', title: 'New messages', description: 'From agents you chat with' },
  { id: 'viewings', title: 'Viewing updates', description: 'Confirmed, moved or cancelled' },
  { id: 'matches', title: 'New matches', description: 'Homes that fit your preferences' },
  { id: 'price-drops', title: 'Price drops', description: 'On homes you saved' },
  { id: 'contracts', title: 'Contracts and payments', description: 'Always sent by email', emailLocked: true },
] as const;
type Channel = 'email' | 'push' | 'sms';
type SettingsMap = Record<string, Record<Channel, boolean>>;
const DEFAULTS: SettingsMap = {
  messages: { email: true, push: true, sms: false },
  viewings: { email: true, push: true, sms: true },
  matches: { email: false, push: true, sms: false },
  'price-drops': { email: false, push: true, sms: false },
  contracts: { email: true, push: true, sms: true },
};

function readSettings(): SettingsMap {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!stored || typeof stored !== 'object') return DEFAULTS;
    return Object.fromEntries(ROWS.map(({ id }) => {
      const row = (stored as Record<string, unknown>)[id];
      const entry = row && typeof row === 'object' ? row as Partial<Record<Channel, unknown>> : {};
      return [id, { email: typeof entry.email === 'boolean' ? entry.email : DEFAULTS[id].email, push: typeof entry.push === 'boolean' ? entry.push : DEFAULTS[id].push, sms: typeof entry.sms === 'boolean' ? entry.sms : DEFAULTS[id].sms }];
    }));
  } catch { return DEFAULTS; }
}

// The server renders the defaults; after hydration the form remounts with the
// settings saved on this device.
export default function NotificationSettingsPanel() {
  const hydrated = useHasHydrated();
  return <NotificationSettingsForm key={hydrated ? 'saved' : 'defaults'} initial={hydrated ? readSettings() : DEFAULTS} />;
}

function NotificationSettingsForm({ initial }: { initial: SettingsMap }) {
  const [settings, setSettings] = useState<SettingsMap>(initial);
  function update(id: string, channel: Channel, checked: boolean) {
    setSettings((current) => {
      const next = { ...current, [id]: { ...current[id], [channel]: checked } };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }

  return <AppBox bordered radius="xl" padding={6} className="min-h-[420px] max-w-[960px] border-base-content/10 shadow-sm">
    <h1 className="text-base font-bold">Notifications</h1>
    <p className="mt-1 text-sm text-base-content/60">Choose how we reach you. Contract and payment emails are always on.</p>
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)_56px_56px_56px] items-center gap-x-2 border-b border-base-content/10 pb-3 text-center text-xs font-semibold text-base-content/55">
      <span className="text-left">Notification type</span><span>Email</span><span>Push</span><span>SMS</span>
    </div>
    <div>{ROWS.map((row) => <div key={row.id} className="grid min-h-[68px] grid-cols-[minmax(0,1fr)_56px_56px_56px] items-center gap-x-2 border-b border-base-content/10 py-3 last:border-b-0">
      <div className="min-w-0"><p className="text-sm font-semibold">{row.title}</p><p className="text-xs text-base-content/60">{row.description}</p></div>
      {(['email', 'push', 'sms'] as const).map((channel) => <span key={channel} className="flex justify-center"><AppSwitch label={`${row.title} by ${channel}`} checked={settings[row.id][channel]} disabled={channel === 'email' && 'emailLocked' in row && row.emailLocked} onChange={(checked) => update(row.id, channel, checked)} /></span>)}
    </div>)}</div>
  </AppBox>;
}
