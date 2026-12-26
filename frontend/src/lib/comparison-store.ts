'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'homebridge:compared-properties';
const CHANGE_EVENT = 'homebridge:comparison-change';
export const MAX_COMPARISONS = 4;
const NONE: string[] = [];

export function getComparedPropertyIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((id): id is string => typeof id === 'string' && id.length > 0))]
      .slice(0, MAX_COMPARISONS);
  } catch {
    return [];
  }
}

export function setComparedPropertyIds(ids: string[]) {
  if (typeof window === 'undefined') return;
  const uniqueIds = [...new Set(ids.filter(Boolean))].slice(0, MAX_COMPARISONS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(uniqueIds));
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

// Adds the property if there is room, or removes it if it is already compared.
export function toggleComparedProperty(id: string) {
  const ids = getComparedPropertyIds();
  if (ids.includes(id)) {
    setComparedPropertyIds(ids.filter((current) => current !== id));
  } else if (ids.length < MAX_COMPARISONS) {
    setComparedPropertyIds([...ids, id]);
  }
}

function subscribe(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

// The list is parsed from storage on every read, so keep the last array while
// its contents are the same; React needs a stable value.
let lastIds = NONE;
function getIdsSnapshot() {
  const ids = getComparedPropertyIds();
  if (ids.join() !== lastIds.join()) lastIds = ids;
  return lastIds;
}

export function useComparedPropertyIds(): string[] {
  return useSyncExternalStore(subscribe, getIdsSnapshot, () => NONE);
}

function getSnapshot() {
  return getComparedPropertyIds().length;
}

export function useComparisonCount() {
  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}

export function useIsCompared(id: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => getComparedPropertyIds().includes(id),
    () => false,
  );
}

export function useIsComparisonFull(): boolean {
  return useComparisonCount() >= MAX_COMPARISONS;
}
