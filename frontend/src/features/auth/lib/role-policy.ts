import { ROLES, type Role, type SignupIntent } from '../../../types/auth.ts';

// Decides whether the post-sign-in step may give a user the BUYER role.
// Pure function: the caller must pass values read fresh from the Clerk
// Backend API, never from session claims (stale claims showing "no role" are
// exactly how an agent could be downgraded to a buyer).

export type RoleDecision =
  | { action: 'keep'; role: Role }
  | { action: 'assign-buyer' }
  | {
      action: 'leave-unassigned';
      reason: 'other-signup-flow' | 'unrecognised-role';
    };

export function isRole(value: unknown): value is Role {
  return (
    typeof value === 'string' && (ROLES as readonly string[]).includes(value)
  );
}

export function decideRole(
  currentRole: unknown,
  signupIntent: unknown,
): RoleDecision {
  // Any valid role is final here. Promotions and changes belong to the
  // backend verification and admin flows.
  if (isRole(currentRole)) return { action: 'keep', role: currentRole };

  // Something is set but it is not a role we know: never overwrite it.
  if (currentRole !== undefined && currentRole !== null) {
    return { action: 'leave-unassigned', reason: 'unrecognised-role' };
  }

  // Agent and company sign-ups get their role after verification. The intent
  // is client-writable, but it can only stop the BUYER write, never grant.
  const intent = signupIntent as SignupIntent | undefined;
  if (intent === 'AGENT' || intent === 'COMPANY') {
    return { action: 'leave-unassigned', reason: 'other-signup-flow' };
  }

  return { action: 'assign-buyer' };
}
