'use server';
// Company dashboard mutations: agent roster decisions
// (PATCH /companies/me/agents/:agentId/status) and removing a listing.
// Only the creating agent can edit or submit a listing.
import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';
import { deleteListing } from '@/features/listings/api/actions';

export { deleteListing };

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
    return {
      ok: false,
      message: 'Only a verified company can review its own agents.',
    };
  }
  if (result.status === 409) {
    return { ok: false, message: 'This agent has already been reviewed.' };
  }
  return {
    ok: false,
    message: 'We could not record that decision. Try again.',
  };
}
