'use client';

import { useSyncExternalStore } from 'react';
import type { Preferences } from '../types/preferences';

// Saved on this device until buyer preferences are stored by the backend.
const STORAGE_KEY = 'homebridge:preferences';
const CHANGE_EVENT = 'homebridge:preferences-change';
const EMPTY: Preferences = {};

let cachedRaw: string | null = null;
let cachedValue: Preferences = EMPTY;

function parse(raw: string | null): Preferences {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return EMPTY;
    const { preferredArea, propertyType, maxBudget } = value as Record<string, unknown>;
    return {
      preferredArea: typeof preferredArea === 'string' ? preferredArea : undefined,
      propertyType: typeof propertyType === 'string' ? propertyType : undefined,
      maxBudget: typeof maxBudget === 'number' && maxBudget > 0 ? maxBudget : undefined,
    };
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): Preferences {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {}
  // Return the same object while the stored value is unchanged, so React
  // does not re-render on every read.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parse(raw);
  }
  return cachedValue;
}

export function setPreferences(preferences: Preferences) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearPreferences() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

export function usePreferences() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

const noopSubscribe = () => () => {};

// False during the server render and the first client render, true after.
// Used to avoid flashing "no preferences" before saved ones are read.
export function useHasHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
