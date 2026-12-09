// Server only: imported by server actions, route handlers and the proxy.

// Server-side calls to the NestJS auth endpoints. Auth always talks to the
// real backend, even while other data still comes from the mock API.
export const AUTH_API_URL = (
  process.env.BACKEND_API_URL ||
  (process.env.NEXT_PUBLIC_API_URL?.startsWith('http')
    ? process.env.NEXT_PUBLIC_API_URL
    : '') ||
  'http://localhost:4000/api/v1'
).replace(/\/$/, '');

export type BackendFailure = {
  ok: false;
  // 0 when the backend could not be reached at all.
  status: number;
  message: string;
  details?: string[];
};

export type BackendResult<T> = { ok: true; data: T } | BackendFailure;

export type BackendTokens = {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
};

// The user object /auth/login, /auth/register/* and /auth/me return.
export type BackendUser = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  companyId?: string;
  buyerPreference?: unknown;
};

export async function backendFetch<T>(
  path: string,
  init: { method?: 'GET' | 'POST'; body?: unknown; token?: string } = {},
): Promise<BackendResult<T>> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  if (init.token) headers.Authorization = `Bearer ${init.token}`;

  let response: Response;
  try {
    response = await fetch(`${AUTH_API_URL}/${path.replace(/^\//, '')}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
    });
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "We couldn't reach HomeBridge. Check your connection and try again.",
    };
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {}

  if (response.ok) {
    // Every success is wrapped as { success, statusCode, data, timestamp }.
    const data =
      json && typeof json === 'object' && 'data' in json
        ? (json as { data: T }).data
        : (json as T);
    return { ok: true, data };
  }

  const raw =
    json && typeof json === 'object' && 'message' in json
      ? (json as { message: unknown }).message
      : undefined;
  const details = Array.isArray(raw)
    ? raw.filter((item): item is string => typeof item === 'string')
    : undefined;
  const message =
    typeof raw === 'string' ? raw : (details?.[0] ?? 'Request failed');
  return { ok: false, status: response.status, message, details };
}
