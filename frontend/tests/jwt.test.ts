import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeToken, isExpiring } from '../src/features/auth/lib/jwt.ts';

function fakeToken(claims: Record<string, unknown>) {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.signature`;
}

const inSeconds = (seconds: number) => Math.floor(Date.now() / 1000) + seconds;

test('reads the backend claims', () => {
  const claims = decodeToken(
    fakeToken({
      sub: 'user-1',
      email: 'abebe@example.com',
      role: 'COMPANY',
      companyId: 'company-1',
      type: 'access',
      exp: 2_000_000_000,
    }),
  );
  assert.deepEqual(claims, {
    sub: 'user-1',
    email: 'abebe@example.com',
    role: 'COMPANY',
    companyId: 'company-1',
    type: 'access',
    exp: 2_000_000_000,
  });
});

test('an unknown role reads as no role', () => {
  assert.equal(
    decodeToken(fakeToken({ sub: 'u', role: 'SUPERUSER' }))?.role,
    null,
  );
});

test('handles non-ASCII names in claims', () => {
  assert.equal(
    decodeToken(fakeToken({ sub: 'u', email: 'አበበ@example.com' }))?.email,
    'አበበ@example.com',
  );
});

test('rejects garbage', () => {
  for (const value of [null, undefined, '', 'abc', 'a.b.c', 'a.e30.c']) {
    assert.equal(decodeToken(value), null);
  }
});

test('expiry check uses a safety margin', () => {
  assert.equal(
    isExpiring(fakeToken({ sub: 'u', exp: inSeconds(3600) })),
    false,
  );
  assert.equal(isExpiring(fakeToken({ sub: 'u', exp: inSeconds(30) })), true);
  assert.equal(
    isExpiring(fakeToken({ sub: 'u', exp: inSeconds(30) }), 0),
    false,
  );
  assert.equal(isExpiring(fakeToken({ sub: 'u' })), true);
  assert.equal(isExpiring(null), true);
});
