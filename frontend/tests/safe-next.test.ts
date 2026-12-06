import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeNext } from '../src/features/auth/lib/safe-next.ts';
import { destinationAfterAuth } from '../src/features/auth/lib/role-home.ts';

test('accepts internal paths with query and hash', () => {
  assert.equal(safeNext('/listings/lst_8f21'), '/listings/lst_8f21');
  assert.equal(safeNext('/listings?area=Bole#map'), '/listings?area=Bole#map');
});

test('rejects open redirects', () => {
  for (const value of [
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    '\\\\evil.com',
    '/%2F%2Fevil.com',
    'javascript:alert(1)',
    ' //evil.com',
    '/\tevil',
    'listings',
    '',
    null,
    undefined,
  ]) {
    assert.equal(
      safeNext(value),
      null,
      `expected ${String(value)} to be rejected`,
    );
  }
});

test('rejects auth screens so login never loops back to itself', () => {
  for (const value of [
    '/login',
    '/login?next=/saved',
    '/register/buyer',
    '/continue',
    '/sso-callback',
    '/LOGIN',
  ]) {
    assert.equal(safeNext(value), null);
  }
});

test('destination: safe next wins', () => {
  assert.equal(
    destinationAfterAuth(
      { role: 'BUYER', onboardingComplete: false },
      '/saved',
    ),
    '/saved',
  );
});

test('destination: new buyer goes to onboarding, returning buyer to For You', () => {
  assert.equal(
    destinationAfterAuth({ role: 'BUYER', onboardingComplete: false }, null),
    '/onboarding',
  );
  assert.equal(
    destinationAfterAuth({ role: 'BUYER', onboardingComplete: true }, null),
    '/recommendations',
  );
});

test('destination: other roles go to their own home and never to onboarding', () => {
  assert.equal(
    destinationAfterAuth({ role: 'AGENT', onboardingComplete: false }, null),
    '/agent/listings',
  );
  assert.equal(
    destinationAfterAuth(
      { role: 'COMPANY_ADMIN', onboardingComplete: false },
      null,
    ),
    '/company/listings',
  );
  assert.equal(
    destinationAfterAuth(
      { role: 'SYSTEM_ADMIN', onboardingComplete: false },
      'https://evil.com',
    ),
    '/admin/listings',
  );
});
