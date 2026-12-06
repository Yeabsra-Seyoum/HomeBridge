'use client';

import { useEffect } from 'react';

// The Navbar applies the saved light/dark theme. Full-screen auth pages have
// no Navbar, so this does the same there.
export function ThemeSync() {
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem('homebridge-theme');
    } catch {}
    const theme =
      saved === 'light' || saved === 'dark'
        ? saved
        : window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    document.documentElement.dataset.theme = theme;
  }, []);
  return null;
}
