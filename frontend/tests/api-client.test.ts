import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient } from '../src/lib/api-client.ts';

type Call = { url: string; auth: string | undefined };

function fakeFetch(
  responses: Array<{ status: number; body: unknown } | Error>,
) {
  const calls: Call[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>;
    calls.push({ url, auth: headers.Authorization });
    const next = responses.shift();
    if (!next) throw new Error('No more fake responses');
    if (next instanceof Error) throw next;
    return new Response(JSON.stringify(next.body), { status: next.status });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

test('unwraps the backend success envelope and sends the token', async () => {
  const { impl, calls } = fakeFetch([
    {
      status: 200,
      body: { success: true, statusCode: 200, data: { count: 3 } },
    },
  ]);
  const client = createApiClient({
    baseUrl: '/api',
    getToken: async () => 'tok',
    fetch: impl,
  });

  const result = await client.get<{ count: number }>('/listings/count', {
    query: { areas: ['Bole', 'CMC'] },
  });

  assert.deepEqual(result, { success: true, data: { count: 3 } });
  assert.equal(calls[0].url, '/api/listings/count?areas=Bole&areas=CMC');
  assert.equal(calls[0].auth, 'Bearer tok');
});

test('retries a 401 once with a fresh token, without signalling session end', async () => {
  const { impl, calls } = fakeFetch([
    { status: 401, body: { success: false, message: 'Unauthorized' } },
    { status: 200, body: { success: true, data: 'ok' } },
  ]);
  const tokens: Array<boolean | undefined> = [];
  let unauthorized = 0;
  const client = createApiClient({
    baseUrl: '/api',
    getToken: async (options) => {
      tokens.push(options?.skipCache);
      return options?.skipCache ? 'fresh' : 'stale';
    },
    onUnauthorized: () => (unauthorized += 1),
    fetch: impl,
  });

  const result = await client.get<string>('/me');

  assert.deepEqual(result, { success: true, data: 'ok' });
  assert.deepEqual(tokens, [undefined, true]);
  assert.deepEqual(
    calls.map((call) => call.auth),
    ['Bearer stale', 'Bearer fresh'],
  );
  assert.equal(unauthorized, 0);
});

test('a second 401 reports UNAUTHENTICATED and calls onUnauthorized once', async () => {
  const { impl } = fakeFetch([
    { status: 401, body: {} },
    { status: 401, body: {} },
  ]);
  let unauthorized = 0;
  const client = createApiClient({
    baseUrl: '/api',
    getToken: async () => 'tok',
    onUnauthorized: () => (unauthorized += 1),
    fetch: impl,
  });

  const result = await client.get('/me');

  assert.equal(result.success, false);
  assert.equal(!result.success && result.error.code, 'UNAUTHENTICATED');
  assert.equal(unauthorized, 1);
});

test('403 is FORBIDDEN and never treated as a session end', async () => {
  const { impl } = fakeFetch([
    { status: 403, body: { success: false, message: 'Forbidden resource' } },
  ]);
  let unauthorized = 0;
  const client = createApiClient({
    baseUrl: '/api',
    getToken: async () => 'tok',
    onUnauthorized: () => (unauthorized += 1),
    fetch: impl,
  });

  const result = await client.get('/admin');

  assert.equal(!result.success && result.error.code, 'FORBIDDEN');
  assert.equal(unauthorized, 0);
});

test('network failures and 5xx become friendly errors and never throw', async () => {
  const { impl } = fakeFetch([
    new TypeError('Failed to fetch'),
    { status: 500, body: { message: 'stack trace…' } },
  ]);
  const client = createApiClient({ baseUrl: '/api', fetch: impl });

  const network = await client.get('/a');
  const server = await client.get('/b');

  assert.equal(!network.success && network.error.code, 'NETWORK');
  assert.equal(!server.success && server.error.code, 'SERVER');
  assert.equal(
    !server.success && server.error.message,
    'Something went wrong on our side. Try again.',
  );
});

test('400 validation keeps the field messages from NestJS', async () => {
  const { impl } = fakeFetch([
    {
      status: 400,
      body: {
        success: false,
        message: ['maxBudget must be a positive number'],
      },
    },
  ]);
  const client = createApiClient({ baseUrl: '/api', fetch: impl });

  const result = await client.put('/users/me/preferences', { maxBudget: -1 });

  assert.equal(!result.success && result.error.code, 'VALIDATION');
  assert.deepEqual(!result.success && result.error.details, [
    'maxBudget must be a positive number',
  ]);
});
