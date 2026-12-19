// Home page hero statistics, derived from public backend endpoints:
// approved listing and company totals, plus the most listed sub-cities.
// Falls back to the bundled demo numbers when the backend is unreachable.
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

const demoStats: ListingStats = {
  verifiedHomes: 1240,
  approvedCompanies: 86,
  neighbourhoods: 24,
  popularAreas: [
    { slug: 'bole', name: 'Bole', verifiedHomes: 412 },
    { slug: 'cmc', name: 'CMC', verifiedHomes: 188 },
    { slug: 'sarbet', name: 'Sarbet', verifiedHomes: 141 },
    { slug: 'ayat', name: 'Ayat', verifiedHomes: 97 },
  ],
};

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function getListingStats(): Promise<ListingStats> {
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
  if (!listings) return demoStats;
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
    popularAreas:
      popularAreas.length > 0
        ? popularAreas
        : demoStats.popularAreas.map((area) => ({
            ...area,
            verifiedHomes: Math.min(area.verifiedHomes, homes),
          })),
  };
}
