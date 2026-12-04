'use client';

import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { AppBox } from '@/components/Blocks/Box';

type ThemePreference = 'system' | 'light' | 'dark';
function systemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function AppearanceSettingsPanel() {
  const [preference, setPreference] = useState<ThemePreference>('system');
  useEffect(() => {
    const saved = localStorage.getItem('homebridge-theme');
    const next: ThemePreference = saved === 'light' || saved === 'dark' ? saved : 'system';
    setPreference(next);
    document.documentElement.dataset.theme = next === 'system' ? systemTheme() : next;
  }, []);

  function selectTheme(next: ThemePreference) {
    setPreference(next);
    const effective = next === 'system' ? systemTheme() : next;
    document.documentElement.dataset.theme = effective;
    try {
      if (next === 'system') localStorage.removeItem('homebridge-theme');
      else localStorage.setItem('homebridge-theme', next);
    } catch {}
    window.dispatchEvent(new Event('homebridge:theme-change'));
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
