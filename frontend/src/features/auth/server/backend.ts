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

export type BackendQuery = Record<
  string,
  string | number | boolean | undefined | (string | number)[]
>;
export async function backendFetch<T>(
  path: string,
  init: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    token?: string;
    query?: BackendQuery;
  } = {},
): Promise<BackendResult<T>> {
  // FormData (file uploads) is sent as multipart; fetch sets its own
  // Content-Type with the boundary.
  const isForm = init.body instanceof FormData;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body !== undefined && !isForm)
    headers['Content-Type'] = 'application/json';
  if (init.token) headers.Authorization = `Bearer ${init.token}`;

  let body: BodyInit | undefined;
  if (isForm) body = init.body as FormData;
  else if (init.body !== undefined) body = JSON.stringify(init.body);

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(init.query ?? {})) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) params.append(key, String(item));
    } else {
      params.set(key, String(value));
    }
  }
  const paramsString = params.toString();
  const search = paramsString ? `?${paramsString}` : '';
  let response: Response;
  try {
    response = await fetch(`${AUTH_API_URL}/${path.replace(/^\//, '')}${search}`, {
      method: init.method ?? 'GET',
      headers,
      body,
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
