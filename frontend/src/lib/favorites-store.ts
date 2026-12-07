'use client';

import { useSyncExternalStore } from 'react';
const KEY = 'homebridge:favorites';
const EVENT = 'homebridge:favorites-change';
const EMPTY: string[] = [];
let cachedRaw: string | null | undefined;
let cachedValue = EMPTY;
function read() {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch {}
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try { const value: unknown = JSON.parse(raw ?? '[]'); cachedValue = Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : EMPTY; }
  catch { cachedValue = EMPTY; }
  return cachedValue;
}
export function toggleFavorite(id: string) {
  const next = read().includes(id) ? read().filter((item) => item !== id) : [...read(), id];
  try { const raw = JSON.stringify(next); localStorage.setItem(KEY, raw); cachedRaw = raw; cachedValue = next; } catch {}
  window.dispatchEvent(new Event(EVENT));
}
export function useFavorites() {
  return useSyncExternalStore((cb) => { window.addEventListener('storage', cb); window.addEventListener(EVENT, cb); return () => { window.removeEventListener('storage', cb); window.removeEventListener(EVENT, cb); }; }, read, () => EMPTY);
}
