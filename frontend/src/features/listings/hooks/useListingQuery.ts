'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ListingQueryDto } from '../types/query';
import { paramsToQuery, queryToParams } from '../utils/query-params';

const TYPING_DEBOUNCE_MS = 400;
// Number fields change on every keystroke, so they wait for a pause.
const TYPED_FIELDS = ['min', 'max', 'smin', 'smax'] as const;

/**
 * Reads the current URL search params into a ListingQueryDto and returns
 * a `setQuery` function that patches the URL with router.replace (no scroll
 * jump, no full navigation). Changing a filter goes back to page 1.
 */
export function useListingQuery(): {
  query: ListingQueryDto;
  setQuery: (patch: Partial<ListingQueryDto>) => void;
} {
  const router = useRouter();
  const params = useSearchParams();
  const query = paramsToQuery(params);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Edits not in the URL yet. Collected, so typing a minimum and then a
  // maximum within the pause keeps both.
  const pending = useRef<Partial<ListingQueryDto>>({});
  const latestParams = useRef(params);
  useEffect(() => {
    latestParams.current = params;
  }, [params]);

  const setQuery = useCallback(
    (patch: Partial<ListingQueryDto>) => {
      if (timer.current) clearTimeout(timer.current);
      pending.current = { ...pending.current, ...patch };

      const apply = () => {
        const next = {
          ...paramsToQuery(latestParams.current),
          page: 1,
          ...pending.current,
        };
        pending.current = {};
        const qs = queryToParams(next).toString();
        router.replace(qs ? `/listings?${qs}` : '/listings', { scroll: false });
      };

      const fields = Object.keys(patch);
      const typing =
        fields.length === 1 && TYPED_FIELDS.some((name) => name === fields[0]);
      if (typing) timer.current = setTimeout(apply, TYPING_DEBOUNCE_MS);
      else apply();
    },
    [router],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return { query, setQuery };
}
