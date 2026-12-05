'use client';

/**
 * Saved-properties client store.
 * Mirrors comparison-store.ts exactly: localStorage + a custom DOM event
 * keeps all subscribers in sync within and across tabs via useSyncExternalStore.
 *
 * API stub points (replace localStorage calls when auth is wired):
 *   GET  /users/me/saved        – replace getSavedPropertyIds
 *   POST /users/me/saved        – call after the add branch in toggleSavedProperty
 *   DEL  /users/me/saved/:id    – call after the remove branch
 *
 * Logged-out heart clicks: pass isLoggedIn=false (default) and a currentPath
 * to redirect to /login?next=<path> before persisting anything.
 */

import { useSyncExternalStore } from 'react';

const STORAGE_KEY  = 'homebridge:saved-properties';
const CHANGE_EVENT = 'homebridge:saved-change';

// ─── Read / write ─────────────────────────────────────────────────────────────

export function getSavedPropertyIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? '[]',
    );
    if (!Array.isArray(raw)) return [];
    return [
      ...new Set(
        raw.filter((id): id is string => typeof id === 'string' && id.length > 0),
      ),
    ];
  } catch {
    return [];
  }
}

export function setSavedPropertyIds(ids: string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([...new Set(ids.filter(Boolean))]),
    );
  } catch {
    // quota exceeded – still fire the event so UI stays consistent
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Toggle a property in the saved list.
 * @param id           Listing ID to toggle.
 * @param currentPath  Current pathname used to build the ?next= redirect URL.
 * @param isLoggedIn   When false, redirects to /login?next=… instead of saving.
 */
export function toggleSavedProperty(
  id: string,
  currentPath?: string,
  isLoggedIn = false,
) {
  if (!isLoggedIn) {
    if (typeof window !== 'undefined') {
      window.location.href = currentPath
        ? `/login?next=${encodeURIComponent(currentPath)}`
        : '/login';
    }
    return;
  }
  const ids = getSavedPropertyIds();
  setSavedPropertyIds(
    ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id],
  );
}

export function removeSavedProperty(id: string) {
  setSavedPropertyIds(getSavedPropertyIds().filter((i) => i !== id));
}

// ─── Subscription ─────────────────────────────────────────────────────────────

function subscribe(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', cb);
  window.addEventListener(CHANGE_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(CHANGE_EVENT, cb);
  };
}

const SERVER_SNAPSHOT: string[] = [];

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useSavedPropertyIds(): string[] {
  return useSyncExternalStore(subscribe, getSavedPropertyIds, () => SERVER_SNAPSHOT);
}

export function useIsSaved(id: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => getSavedPropertyIds().includes(id),
    () => false,
  );
}

export function useSavedCount(): number {
  return useSyncExternalStore(
    subscribe,
    () => getSavedPropertyIds().length,
    () => 0,
  );
}
