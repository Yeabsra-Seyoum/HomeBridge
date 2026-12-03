'use server';

import { auth, clerkClient } from '@clerk/nextjs/server';
import type { AccountState } from '@/types/auth';
import { decideRole, isRole } from '../lib/role-policy';

// The only frontend code allowed to write Clerk publicMetadata.
// - Takes no arguments: the caller can't pass a role or a user id.
// - Reads the user fresh from the Clerk Backend API, never from session
//   claims, which can be stale.
// - Only ever writes role BUYER, and only to a user with no role at all.
// This is not the security boundary for data: the NestJS guards are. It just
// sets up new buyer accounts.

export type AccountResult =
  | { ok: true; account: AccountState }
  | { ok: false; reason: 'signed-out' | 'no-role' | 'error' };

export async function ensureBuyerRole(): Promise<AccountResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, reason: 'signed-out' };

  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const decision = decideRole(
      user.publicMetadata.role,
      user.unsafeMetadata.signupIntent,
    );
    const onboardingComplete = user.publicMetadata.onboardingComplete === true;

    if (decision.action === 'keep') {
      return { ok: true, account: { role: decision.role, onboardingComplete } };
    }
    if (decision.action === 'leave-unassigned') {
      if (decision.reason === 'unrecognised-role') {
        console.warn(
          `[auth] user ${userId} has an unrecognised role; left unchanged`,
        );
      }
      return { ok: false, reason: 'no-role' };
    }

    // updateUserMetadata deep-merges, so other publicMetadata keys stay.
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { role: 'BUYER' },
    });
    return { ok: true, account: { role: 'BUYER', onboardingComplete } };
  } catch (error) {
    console.error('[auth] ensureBuyerRole failed', error);
    return { ok: false, reason: 'error' };
  }
}

// Marks onboarding as done (answered or skipped), so returning buyers skip it.
// Only for users whose fresh role is BUYER; never touches the role itself.
export async function completeOnboarding(): Promise<{ ok: boolean }> {
  const { userId } = await auth();
  if (!userId) return { ok: false };

  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    if (
      !isRole(user.publicMetadata.role) ||
      user.publicMetadata.role !== 'BUYER'
    ) {
      return { ok: false };
    }
    if (user.publicMetadata.onboardingComplete === true) return { ok: true };

    await client.users.updateUserMetadata(userId, {
      publicMetadata: { onboardingComplete: true },
    });
    return { ok: true };
  } catch (error) {
    console.error('[auth] completeOnboarding failed', error);
    return { ok: false };
  }
}
