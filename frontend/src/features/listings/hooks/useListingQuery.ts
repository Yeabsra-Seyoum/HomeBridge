'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ListingQueryDto } from '../types/query';
import { paramsToQuery, queryToParams } from '../utils/query-params';

const PRICE_DEBOUNCE_MS = 400;

/**
 * Reads the current URL search params into a ListingQueryDto and returns
 * a stable `setQuery` function that patches the URL with router.replace
 * (no scroll jump, no full navigation).
 *
 * Price fields (min/max) are debounced by 400 ms to avoid a request on
 * every keystroke.
 */
export function useListingQuery(): {
  query: ListingQueryDto;
  setQuery: (patch: Partial<ListingQueryDto>) => void;
} {
  const router      = useRouter();
  const params      = useSearchParams();
  const query       = paramsToQuery(params);

  // Debounce timer for price fields only.
  const priceTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setQuery = useCallback(
    (patch: Partial<ListingQueryDto>) => {
      const isPricePatch = 'min' in patch || 'max' in patch;

      if (isPricePatch) {
        if (priceTimer.current) clearTimeout(priceTimer.current);
        priceTimer.current = setTimeout(() => {
          const next = { ...paramsToQuery(params), ...patch, page: 1 };
          const qs   = queryToParams(next).toString();
          router.replace(qs ? `/listings?${qs}` : '/listings', { scroll: false });
        }, PRICE_DEBOUNCE_MS);
      } else {
        const next = { ...paramsToQuery(params), ...patch, page: 1 };
        const qs   = queryToParams(next).toString();
        router.replace(qs ? `/listings?${qs}` : '/listings', { scroll: false });
      }
    },
    // params is a stable object from Next; router is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params, router],
  );

  // Clean up debounce timer on unmount.
  useEffect(() => {
    return () => {
      if (priceTimer.current) clearTimeout(priceTimer.current);
    };
  }, []);

  return { query, setQuery };
}
