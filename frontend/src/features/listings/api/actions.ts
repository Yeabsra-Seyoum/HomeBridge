'use server';
// Listing mutations shared by buyers (save/unsave) and by agents/companies
// (create, update, submit for review, delete). Tokens come from the session
// cookies; the browser never handles them directly.
import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';
import type { BackendListing } from '@/types/backend';

async function token() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIES.access)?.value;
}

export type ListingActionResult =
  | { ok: true }
  | { ok: false; message: string };

function messageFor(status: number, fallback: string) {
  if (status === 401) return 'Your session ended. Sign in and try again.';
  if (status === 403) return 'Your account cannot perform this action.';
  if (status === 404) return 'This listing is no longer available.';
  return fallback;
}

export async function saveListing(
  listingId: string,
): Promise<ListingActionResult> {
  const result = await backendFetch(`listings/${listingId}/save`, {
    method: 'POST',
    token: await token(),
  });
  return result.ok
    ? { ok: true }
    : { ok: false, message: messageFor(result.status, 'Could not save the listing.') };
}

export async function unsaveListing(
  listingId: string,
): Promise<ListingActionResult> {
  const result = await backendFetch(`listings/${listingId}/save`, {
    method: 'DELETE',
    token: await token(),
  });
  return result.ok
    ? { ok: true }
    : {
        ok: false,
        message: messageFor(result.status, 'Could not remove the listing.'),
      };
}

export type CreateListingInput = {
  title: string;
  description: string;
  propertyType: string;
  city: string;
  subCity: string;
  areaOrAddress: string;
  bedrooms: number;
  bathrooms: number;
  sizeM2: number;
  totalPrice: number;
  currency?: string;
  paymentTerms: string;
  finishingLevel: string;
  images?: string[];
};

export async function createListing(
  input: CreateListingInput,
): Promise<{ ok: true; listing: BackendListing } | { ok: false; message: string }> {
  const result = await backendFetch<BackendListing>('listings', {
    method: 'POST',
    token: await token(),
    body: input,
  });
  if (result.ok) return { ok: true, listing: result.data };
  if (result.status === 0) return { ok: false, message: result.message };
  return {
    ok: false,
    message: result.details?.[0] ?? result.message ?? 'Could not create the listing.',
  };
}

export type UpdateListingInput = Partial<CreateListingInput> & {
  agentId?: string;
};

export async function updateListing(
  listingId: string,
  input: UpdateListingInput,
): Promise<ListingActionResult> {
  const result = await backendFetch(`listings/${listingId}`, {
    method: 'PATCH',
    token: await token(),
    body: input,
  });
  return result.ok
    ? { ok: true }
    : {
        ok: false,
        message:
          result.details?.[0] ??
          messageFor(result.status, 'Could not update the listing.'),
      };
}

export async function submitListingForReview(
  listingId: string,
): Promise<ListingActionResult> {
  const result = await backendFetch(`listings/${listingId}/submit`, {
    method: 'POST',
    token: await token(),
  });
  return result.ok
    ? { ok: true }
    : {
        ok: false,
        message: messageFor(
          result.status,
          'Could not send the listing for review.',
        ),
      };
}

export async function deleteListing(
  listingId: string,
): Promise<ListingActionResult> {
  const result = await backendFetch(`listings/${listingId}`, {
    method: 'DELETE',
    token: await token(),
  });
  return result.ok
    ? { ok: true }
    : {
        ok: false,
        message: messageFor(result.status, 'Could not delete the listing.'),
      };
}
