'use client';

import { useEffect, useSyncExternalStore } from 'react';

const RECENT = 'homebridge:recently-viewed';
const TAB = 'homebridge:recommendation-tab';
const EVENT = 'homebridge:discovery-change';
const VISITED = 'homebridge:recommendations-visited';
type Tab = 'matches' | 'newest' | 'price-drops' | 'recent';
const EMPTY_IDS: string[] = [];
let recentRaw: string | null | undefined;
let recentValue = EMPTY_IDS;
function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(EVENT, onChange);
  return () => { window.removeEventListener('storage', onChange); window.removeEventListener(EVENT, onChange); };
}

function readIds() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(RECENT);
  } catch {}
  if (raw === recentRaw) return recentValue;
  recentRaw = raw;
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    recentValue = Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : EMPTY_IDS;
  } catch { recentValue = EMPTY_IDS; }
  return recentValue;
}
export function recordListingView(id: string) {
  try {
    const next = [id, ...readIds().filter((item) => item !== id)].slice(0, 30);
    const raw = JSON.stringify(next);
    localStorage.setItem(RECENT, raw);
    recentRaw = raw;
    recentValue = next;
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
// Read once per page load, so marking the visit doesn't flip the greeting
// while the buyer is still on the page.
let firstVisit: boolean | undefined;
function readFirstVisit() {
  if (firstVisit === undefined) {
    try { firstVisit = !localStorage.getItem(VISITED); } catch { firstVisit = false; }
  }
  return firstVisit;
}
export function useFirstVisit() {
  const value = useSyncExternalStore(subscribe, readFirstVisit, () => false);
  useEffect(() => { try { localStorage.setItem(VISITED, '1'); } catch {} }, []);
  return value;
}
export function useRecentlyViewed() {
  return useSyncExternalStore(subscribe, readIds, () => EMPTY_IDS);
}
export function useDiscoveryTab(): [Tab, (tab: Tab) => void] {
  const tab = useSyncExternalStore(subscribe, (): Tab => {
    const value = localStorage.getItem(TAB);
    return value === 'newest' || value === 'price-drops' || value === 'recent' ? value : 'matches';
  }, (): Tab => 'matches');
  return [tab, (next) => { try { localStorage.setItem(TAB, next); } catch {} window.dispatchEvent(new Event(EVENT)); }];
}
