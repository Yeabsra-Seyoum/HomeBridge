import type { Metadata } from 'next';
import { CompareClient } from '@/features/comparison/components/CompareClient';

export const metadata: Metadata = { title: 'Compare homes | HomeBridge' };

const MAX_SHARED = 4;

// ?ids=a,b,c opens a comparison someone shared.
export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string | string[] }>;
}) {
  const { ids } = await searchParams;
  const sharedIds = [...new Set(String(ids ?? '').split(','))]
    .filter(Boolean)
    .slice(0, MAX_SHARED);
  return <CompareClient key={sharedIds.join()} sharedIds={sharedIds} />;
}
