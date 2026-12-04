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

// Demo numbers until the backend adds GET /listings/stats.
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

// Replace with a fetch to `${process.env.NEXT_PUBLIC_API_URL}/listings/stats`
// once the endpoint is ready.
export async function getListingStats(): Promise<ListingStats> {
  return demoStats;
}
