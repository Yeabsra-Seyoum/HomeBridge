'use server';
// Company dashboard mutations: agent roster decisions
// (PATCH /companies/me/agents/:agentId/status) and listing lifecycle calls
// (create/update/submit/delete through the listings endpoints).
import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';
import {
  deleteListing,
  submitListingForReview,
  updateListing,
} from '@/features/listings/api/actions';
import { finishingEnum } from './company';

export { deleteListing, submitListingForReview };

async function token() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIES.access)?.value;
}

export type CompanyActionResult =
  | { ok: true }
  | { ok: false; message: string };

export async function decideAgentStatus(input: {
  agentId: string;
  status: 'APPROVED' | 'REJECTED';
  reason?: string;
}): Promise<CompanyActionResult> {
  const result = await backendFetch(
    `companies/me/agents/${input.agentId}/status`,
    {
      method: 'PATCH',
      token: await token(),
      body: {
        status: input.status,
        ...(input.status === 'REJECTED' ? { reason: input.reason } : {}),
      },
    },
  );
  if (result.ok) return { ok: true };
  if (result.status === 0) return { ok: false, message: result.message };
  if (result.status === 403) {
    return { ok: false, message: 'Only companies can review their agents.' };
  }
  return {
    ok: false,
    message: 'We could not record that decision. Try again.',
  };
}

export type CompanyListingPatch = {
  title: string;
  neighborhood: string;
  totalPrice: number;
  sizeM2: number;
  finishingLevel: string;
  paymentTerms: string;
};

// Editing a listing from the company dashboard. Price, size or payment term
// changes on an approved listing send it back to pending review.
export async function updateCompanyListing(
  listingId: string,
  patch: CompanyListingPatch,
): Promise<CompanyActionResult> {
  return updateListing(listingId, {
    title: patch.title,
    areaOrAddress: patch.neighborhood,
    totalPrice: patch.totalPrice,
    sizeM2: patch.sizeM2,
    finishingLevel: finishingEnum(patch.finishingLevel),
    paymentTerms: patch.paymentTerms,
  });
}
