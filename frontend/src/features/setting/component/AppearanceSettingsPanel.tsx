'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { AppBox } from '@/components/Blocks/Box';

type ThemePreference = 'system' | 'light' | 'dark';
function systemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const THEME_EVENT = 'homebridge:theme-change';
function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem('homebridge-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch { return 'system'; }
}
function applyTheme(preference: ThemePreference) {
  document.documentElement.dataset.theme = preference === 'system' ? systemTheme() : preference;
}
function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(THEME_EVENT, onChange);
  return () => { window.removeEventListener('storage', onChange); window.removeEventListener(THEME_EVENT, onChange); };
}

export default function AppearanceSettingsPanel() {
  const preference = useSyncExternalStore(subscribe, readPreference, (): ThemePreference => 'system');
  useEffect(() => { applyTheme(readPreference()); }, []);

  function selectTheme(next: ThemePreference) {
    applyTheme(next);
    try {
      if (next === 'system') localStorage.removeItem('homebridge-theme');
      else localStorage.setItem('homebridge-theme', next);
    } catch {}
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  const options: { value: ThemePreference; title: string; note: string; Icon: typeof Sun; preview: string }[] = [
    { value: 'system', title: 'System', note: 'Use your device setting', Icon: Monitor, preview: 'bg-gradient-to-r from-base-100 to-base-300' },
    { value: 'light', title: 'Light', note: 'Bright and clear', Icon: Sun, preview: 'bg-base-100' },
    { value: 'dark', title: 'Dark', note: 'Low light appearance', Icon: Moon, preview: 'bg-neutral' },
  ];

  return <AppBox bordered radius="xl" padding={6} className="min-h-[420px] max-w-[960px] border-base-content/10 shadow-sm">
    <h1 className="text-base font-bold">Appearance</h1>
    <p className="mt-1 text-sm text-base-content/60">Choose how HomeBridge looks on this device.</p>
    <fieldset className="mt-5 grid gap-3 sm:grid-cols-3"><legend className="sr-only">Color theme</legend>{options.map(({ value, title, note, Icon, preview }) => <button key={value} type="button" aria-pressed={preference === value} onClick={() => selectTheme(value)} className={`rounded-xl border p-3.5 text-left transition-colors ${preference === value ? 'border-primary ring-1 ring-primary/30' : 'border-base-content/15 hover:border-primary/40'}`}>
      <span className={`mb-3 grid h-20 place-items-center overflow-hidden rounded-lg border border-base-content/10 ${preview}`}><Icon size={24} className={value === 'dark' ? 'text-neutral-content' : 'text-primary'} /></span>
      <span className="block text-sm font-semibold">{title}</span><span className="mt-0.5 block text-xs text-base-content/60">{note}</span>
    </button>)}</fieldset>
  </AppBox>;
}
