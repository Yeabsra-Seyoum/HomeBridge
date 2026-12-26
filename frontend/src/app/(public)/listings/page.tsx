import { Suspense } from 'react';
import type { SearchParams } from 'next/dist/server/request/search-params';
import { getAreas, getListingsPage } from '@/features/listings/api/listings';
import { paramsToQuery } from '@/features/listings/utils/query-params';
import { ExploreClient } from '@/features/listings/components/ExploreClient';
import { SkeletonCard } from '@/components/Blocks/Skeleton';

/** Convert a Next.js searchParams plain object to our query DTO. */
function resolvedParamsToQuery(raw: Record<string, string | string[] | undefined>) {
  // Build a URLSearchParams-compatible flat record so we can reuse paramsToQuery.
  // We pass it as a cast since the function only reads .get() and .has(), which
  // URLSearchParams satisfies — the strict type mismatch is on unused methods.
  const p = new URLSearchParams(
    Object.entries(raw).flatMap(([k, v]) =>
      Array.isArray(v) ? v.map<[string, string]>((val) => [k, val]) : v != null ? [[k, v]] : [],
    ),
  );
  // paramsToQuery expects ReadonlyURLSearchParams; wrap with a compatible shim.
  return paramsToQuery(p as unknown as Parameters<typeof paramsToQuery>[0]);
}

/** Thin async wrapper — parse URL params server-side, pre-fetch the first
 *  page, then hand data to the interactive client shell. */
async function ExploreLoader({ searchParams }: { searchParams: SearchParams }) {
  const resolved = await Promise.resolve(searchParams) as Record<string, string | string[] | undefined>;
  const query = resolvedParamsToQuery(resolved);
  const [initial, areas] = await Promise.all([
    getListingsPage(query),
    getAreas(),
  ]);
  return <ExploreClient initial={initial} areas={areas} />;
}

function LoadingGrid() {
  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8">
      <div className="mb-6 h-8 w-48 animate-pulse rounded-lg bg-base-300" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    </div>
  );
}

export default function ListingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<LoadingGrid />}>
      <ExploreLoader searchParams={searchParams} />
    </Suspense>
  );
}
