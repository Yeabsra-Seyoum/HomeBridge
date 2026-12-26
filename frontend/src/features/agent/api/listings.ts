// Server-side loader for the agent's own listings across every state
// (GET /listings/my/listings), mapped into the shared company-listing shape
// the dashboard tables render.
import type { BackendListing } from '@/types/backend';
import { backendFetch } from '@/features/auth/server/backend';
import { getServerToken, serverGetPage } from '@/lib/server/api';
import { finishingLabel } from '@/features/listings/types/options';
import type { CompanyListing } from '@/features/company/types/company';

const PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&q=80&auto=format&fit=crop';

export async function getMyAgentListings(): Promise<CompanyListing[]> {
  const token = await getServerToken();
  if (!token) return [];
  const page = await serverGetPage<BackendListing>(
    'listings/my/listings',
    { page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'DESC' },
    token,
  );
  return page.items.map((listing) => {
    const image = listing.images?.[0]?.fileRef;
    return {
      id: listing.id,
      title: listing.title,
      neighborhood: listing.areaOrAddress,
      city: listing.city,
      propertyType: listing.propertyType,
      bedrooms: listing.bedrooms,
      bathrooms: listing.bathrooms,
      sizeM2: Number(listing.sizeM2),
      totalPrice: Number(listing.totalPrice),
      currency: 'ETB',
      paymentTerms: listing.paymentTerms,
      finishingLevel: finishingLabel(listing.finishingLevel),
      state: listing.state ?? 'DRAFT',
      rejectionReason: listing.rejectionReason ?? undefined,
      agentId: listing.agent?.id ?? '',
      agentName: listing.agent?.fullName ?? 'You',
      imageUrl:
        image && (/^https?:\/\//.test(image) || image.startsWith('/'))
          ? image
          : PLACEHOLDER_IMAGE,
      updatedAt: listing.updatedAt,
    };
  });
}

/** One of the agent's own listings, for the edit form. */
export async function getMyListing(id: string): Promise<BackendListing | null> {
  const token = await getServerToken();
  const result = await backendFetch<BackendListing>(
    `listings/${encodeURIComponent(id)}`,
    { token: token ?? undefined },
  );
  if (result.ok) return result.data;
  if (result.status === 400 || result.status === 404) return null;
  throw new Error(`Listing could not be loaded (${result.status})`);
}
