import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideRole } from '../src/features/auth/lib/role-policy.ts';

test('a user with no role and the buyer intent becomes a buyer', () => {
  assert.deepEqual(decideRole(undefined, 'BUYER'), { action: 'assign-buyer' });
});

test('a user with no role and no intent (Google from login) becomes a buyer', () => {
  assert.deepEqual(decideRole(undefined, undefined), {
    action: 'assign-buyer',
  });
  assert.deepEqual(decideRole(null, undefined), { action: 'assign-buyer' });
});

test('privileged roles are never downgraded, whatever the intent says', () => {
  for (const role of ['AGENT', 'COMPANY_ADMIN', 'SYSTEM_ADMIN'] as const) {
    for (const intent of [undefined, 'BUYER', 'AGENT', 'COMPANY']) {
      assert.deepEqual(decideRole(role, intent), { action: 'keep', role });
    }
  }
});

test('an existing buyer is kept as a buyer', () => {
  assert.deepEqual(decideRole('BUYER', 'BUYER'), {
    action: 'keep',
    role: 'BUYER',
  });
});

test('agent and company sign-ups are left for their own flows', () => {
  assert.deepEqual(decideRole(undefined, 'AGENT'), {
    action: 'leave-unassigned',
    reason: 'other-signup-flow',
  });
  assert.deepEqual(decideRole(undefined, 'COMPANY'), {
    action: 'leave-unassigned',
    reason: 'other-signup-flow',
  });
});

test('an unrecognised role value is never overwritten', () => {
  for (const value of ['admin', 'buyer', '', 42, { role: 'BUYER' }]) {
    assert.deepEqual(decideRole(value, 'BUYER'), {
      action: 'leave-unassigned',
      reason: 'unrecognised-role',
    });
  }
});
