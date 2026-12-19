'use server';
// Admin moderation decisions: company verification
// (PATCH /admin/companies/:id/verify) and listing review
// (PATCH /admin/listings/:id/review).
import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';

async function token() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIES.access)?.value;
}

export type AdminActionResult =
  | { ok: true }
  | { ok: false; message: string };

export async function verifyCompany(input: {
  companyId: string;
  state: 'APPROVED' | 'REJECTED';
  reason?: string;
}): Promise<AdminActionResult> {
  const result = await backendFetch(
    `admin/companies/${input.companyId}/verify`,
    {
      method: 'PATCH',
      token: await token(),
      body: {
        state: input.state,
        ...(input.state === 'REJECTED' ? { reason: input.reason } : {}),
      },
    },
  );
  if (result.ok) return { ok: true };
  if (result.status === 0) return { ok: false, message: result.message };
  return {
    ok: false,
    message:
      result.details?.[0] ??
      'We could not record that verification decision.',
  };
}

export async function reviewListing(input: {
  listingId: string;
  state: 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
}): Promise<AdminActionResult> {
  const result = await backendFetch(
    `admin/listings/${input.listingId}/review`,
    {
      method: 'PATCH',
      token: await token(),
      body: {
        state: input.state,
        ...(input.state === 'REJECTED'
          ? { rejectionReason: input.rejectionReason }
          : {}),
      },
    },
  );
  if (result.ok) return { ok: true };
  if (result.status === 0) return { ok: false, message: result.message };
  return {
    ok: false,
    message: result.details?.[0] ?? 'We could not record that review.',
  };
}
