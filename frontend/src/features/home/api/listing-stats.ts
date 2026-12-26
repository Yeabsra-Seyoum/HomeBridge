// Home page hero statistics, derived from public backend endpoints:
// approved listing and company totals, plus the most listed sub-cities.
// null means they could not be loaded; the page then shows no numbers.
import type {
  BackendListing,
  BackendPaginated,
  BackendPublicCompany,
} from '@/types/backend';
import { serverGet } from '@/lib/server/api';

export type AreaStat = {
  slug: string;
  name: string;
  verifiedHomes: number;
};
export type ListingStats = {
  verifiedHomes: number;
  approvedCompanies: number;
  neighbourhoods: number;
  popularAreas: AreaStat[];
};

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function getListingStats(): Promise<ListingStats | null> {
  const [listings, companies, areaPage] = await Promise.all([
    serverGet<BackendPaginated<BackendListing>>('listings', {
      page: 1,
      limit: 1,
    }),
    serverGet<BackendPaginated<BackendPublicCompany>>('companies', {
      page: 1,
      limit: 1,
    }),
    serverGet<BackendPaginated<BackendListing>>('listings', {
      page: 1,
      limit: 100,
      sortBy: 'createdAt',
      sortOrder: 'DESC',
    }),
  ]);
  if (!listings) return null;
  const homes = listings.total ?? 0;
  const areaCounts = new Map<string, number>();
  for (const listing of areaPage?.items ?? []) {
    const area = listing.subCity || listing.areaOrAddress;
    if (!area) continue;
    areaCounts.set(area, (areaCounts.get(area) ?? 0) + 1);
  }
  const popularAreas = [...areaCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => ({
      slug: slugify(name),
      name,
      verifiedHomes: count,
    }));
  return {
    verifiedHomes: homes,
    approvedCompanies: companies?.total ?? 0,
    neighbourhoods: areaCounts.size,
    popularAreas,
  };
}
