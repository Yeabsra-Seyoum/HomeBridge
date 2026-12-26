'use client';

/**
 * The buyer's saved listing ids, shared by every heart on the page.
 *
 * The backend owns the list (FR-018). It is loaded once per signed-in buyer
 * and kept in memory; a change shows immediately and is undone when the
 * backend refuses it.
 */

import { useEffect, useSyncExternalStore } from 'react';
import {
  loadSavedListingIds,
  saveListing,
  unsaveListing,
  type ListingActionResult,
} from '@/features/listings/api/actions';

const EMPTY: readonly string[] = [];

let ownerId: string | null = null;
let ids: readonly string[] = EMPTY;
// Changes made while the first load is running must survive it.
let changes = new Map<string, boolean>();
const listeners = new Set<() => void>();

function setIds(next: readonly string[]) {
  ids = next;
  listeners.forEach((listener) => listener());
}

function apply(id: string, saved: boolean) {
  const others = ids.filter((item) => item !== id);
  setIds(saved ? [...others, id] : others);
}

function setOwner(userId: string | null) {
  if (userId === ownerId) return;
  ownerId = userId;
  changes = new Map();
  setIds(EMPTY);
  if (!userId) return;
  void loadSavedListingIds()
    .catch(() => null)
    .then((loaded) => {
      if (ownerId !== userId) return;
      if (!loaded) {
        // Try again the next time a page with hearts opens.
        ownerId = null;
        return;
      }
      const merged = new Set(loaded);
      changes.forEach((saved, id) =>
        saved ? merged.add(id) : merged.delete(id),
      );
      setIds([...merged]);
    });
}

export async function setSaved(
  id: string,
  saved: boolean,
): Promise<ListingActionResult> {
  changes.set(id, saved);
  apply(id, saved);
  const result = await (saved ? saveListing(id) : unsaveListing(id)).catch(
    (): ListingActionResult => ({
      ok: false,
      message: 'Check your connection and try again.',
    }),
  );
  if (!result.ok) {
    changes.set(id, !saved);
    apply(id, !saved);
  }
  return result;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Pass the signed-in buyer's id, or null for everyone else. */
export function useSavedIds(buyerId: string | null): readonly string[] {
  useEffect(() => setOwner(buyerId), [buyerId]);
  return useSyncExternalStore(
    subscribe,
    () => ids,
    () => EMPTY,
  );
}
