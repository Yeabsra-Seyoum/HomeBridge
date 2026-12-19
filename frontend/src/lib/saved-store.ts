'use client';

/**
 * Saved-properties store.
 *
 * Mirrors the comparison-store.ts pattern:
 *   - localStorage for unauthenticated users
 *   - Dispatches a custom DOM event so every subscriber re-renders in the
 *     same tab (useSyncExternalStore) and storage events keep other tabs in
 *     sync.
 *
 * API stub points:
 *   GET  /users/me/saved        → replace getSavedPropertyIds with a fetch
 *   POST /users/me/saved        → call after localStorage write when authed
 *   DEL  /users/me/saved/:id    → call after localStorage remove when authed
 *
 * Logged-out heart clicks redirect to /login?next=<current-path> so users
 * land back after sign-in.  Pass the current pathname to toggleSavedProperty.
 */

import { useSyncExternalStore } from 'react';

const STORAGE_KEY  = 'homebridge:saved-properties';
const CHANGE_EVENT = 'homebridge:saved-change';

// ─── Read / write ─────────────────────────────────────────────────────────────

// useSyncExternalStore calls getSnapshot repeatedly and re-renders whenever
// the returned reference changes, so the parsed array is cached against the
// raw storage string and only rebuilt when storage actually changes.
let cachedRaw: string | null = null;
let cachedIds: string[] = [];

function parseIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [
    ...new Set(
      raw.filter((id): id is string => typeof id === 'string' && id.length > 0),
    ),
  ];
}

function readRaw(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return cachedRaw;
  }
}

/** The saved listing ids. Referentially stable between reads of the same storage state. */
export function getSavedPropertyIds(): string[] {
  if (typeof window === 'undefined') return cachedIds;
  const raw = readRaw();
  if (raw === cachedRaw) return cachedIds;
  try {
    cachedIds = parseIds(JSON.parse(raw ?? '[]'));
  } catch {
    cachedIds = [];
  }
  cachedRaw = raw;
  return cachedIds;
}

export function setSavedPropertyIds(ids: string[]) {
  if (typeof window === 'undefined') return;
  const unique = [...new Set(ids.filter(Boolean))];
  const raw = JSON.stringify(unique);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Storage quota exceeded — still fire the event so the UI stays consistent.
  }
  cachedRaw = raw;
  cachedIds = unique;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Toggle a property in the saved list.
 *
 * @param id           The listing ID to toggle.
 * @param currentPath  The current page path, e.g. "/listings/demo-bole-3bed".
 *                     Used to build the ?next= redirect for logged-out users.
 *                     Pass undefined to skip the redirect (e.g. already on /login).
 * @param isLoggedIn   When false the function redirects to /login?next=...
 *                     instead of persisting the change.
 */
export function toggleSavedProperty(
  id: string,
  currentPath?: string,
  isLoggedIn = false,
) {
  if (!isLoggedIn) {
    if (typeof window !== 'undefined') {
      const next = currentPath
        ? `/login?next=${encodeURIComponent(currentPath)}`
        : '/login';
      window.location.href = next;
    }
    return;
  }
  const ids = getSavedPropertyIds();
  if (ids.includes(id)) {
    setSavedPropertyIds(ids.filter((current) => current !== id));
  } else {
    setSavedPropertyIds([...ids, id]);
  }
}

export function removeSavedProperty(id: string) {
  setSavedPropertyIds(getSavedPropertyIds().filter((current) => current !== id));
}

// ─── Subscription (useSyncExternalStore) ──────────────────────────────────────

function subscribe(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

function getSnapshot() {
  return getSavedPropertyIds();
}

const serverSnapshot: string[] = [];

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useSavedPropertyIds(): string[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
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
