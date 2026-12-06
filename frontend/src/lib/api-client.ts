import type { ApiError, ApiErrorCode, ApiResponse } from '../types/api';

// HTTP transport only: it attaches the token, unwraps the backend envelope and
// turns every failure into an ApiError. It never signs out, shows a toast or
// navigates; the onUnauthorized callback lets the UI decide what to do.
// No React or Clerk imports, so it runs on the server, in the browser and in
// tests with a fake token source.

export type GetToken = (options?: {
  skipCache?: boolean;
}) => Promise<string | null>;

export type ApiClientOptions = {
  baseUrl: string;
  getToken?: GetToken;
  // Called once when a request is still 401 after a retry with a fresh token.
  onUnauthorized?: () => void;
  fetch?: typeof fetch;
};

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type RequestOptions = {
  signal?: AbortSignal;
  query?: Record<
    string,
    string | number | boolean | undefined | (string | number)[]
  >;
};

export type ApiClient = ReturnType<typeof createApiClient>;

const STATUS_CODES: Record<number, ApiErrorCode> = {
  400: 'VALIDATION',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION',
  429: 'RATE_LIMITED',
};

const FALLBACK_MESSAGE = 'Something went wrong on our side. Try again.';

function buildUrl(
  baseUrl: string,
  path: string,
  query?: RequestOptions['query'],
) {
  const url = `${baseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    if (Array.isArray(value))
      value.forEach((item) => params.append(key, String(item)));
    else params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function toError(status: number, body: unknown): ApiError {
  const code: ApiErrorCode =
    STATUS_CODES[status] ?? (status >= 500 ? 'SERVER' : 'UNKNOWN');
  const raw =
    body && typeof body === 'object' && 'message' in body
      ? (body as { message: unknown }).message
      : undefined;

  // NestJS validation errors send message as a list of field messages.
  const details = Array.isArray(raw)
    ? raw.filter((item): item is string => typeof item === 'string')
    : undefined;
  const message =
    code === 'SERVER' || code === 'UNKNOWN'
      ? FALLBACK_MESSAGE
      : typeof raw === 'string'
        ? raw
        : (details?.[0] ?? FALLBACK_MESSAGE);

  return { code, status, message, details };
}

export function createApiClient({
  baseUrl,
  getToken,
  onUnauthorized,
  fetch: fetchImpl = globalThis.fetch,
}: ApiClientOptions) {
  async function send(
    method: Method,
    path: string,
    body: unknown,
    options: RequestOptions,
    token: string | null,
  ) {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    return fetchImpl(buildUrl(baseUrl, path, options.query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: options.signal,
      credentials: 'same-origin',
    });
  }

  async function request<T>(
    method: Method,
    path: string,
    body?: unknown,
    options: RequestOptions = {},
  ): Promise<ApiResponse<T>> {
    let response: Response;
    try {
      const token = getToken ? await getToken() : null;
      response = await send(method, path, body, options, token);

      // Clerk session tokens live about 60 s, so a request can leave just as
      // its token expires. Retry once with a fresh token before treating the
      // session as over.
      if (response.status === 401 && getToken) {
        const freshToken = await getToken({ skipCache: true });
        if (freshToken) {
          response = await send(method, path, body, options, freshToken);
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError')
        throw error;
      return {
        success: false,
        error: { code: 'NETWORK', message: FALLBACK_MESSAGE },
      };
    }

    const json = await readJson(response);

    if (!response.ok) {
      if (response.status === 401) onUnauthorized?.();
      return { success: false, error: toError(response.status, json) };
    }

    // The backend wraps every success as { success: true, data }.
    if (json && typeof json === 'object' && 'success' in json) {
      const envelope = json as { success: boolean; data?: T };
      if (envelope.success) return { success: true, data: envelope.data as T };
      return { success: false, error: toError(response.status, json) };
    }
    return { success: true, data: json as T };
  }

  return {
    get: <T>(path: string, options?: RequestOptions) =>
      request<T>('GET', path, undefined, options),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>('POST', path, body, options),
    put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>('PUT', path, body, options),
    patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>('PATCH', path, body, options),
    del: <T>(path: string, options?: RequestOptions) =>
      request<T>('DELETE', path, undefined, options),
  };
}

// The real NestJS API when NEXT_PUBLIC_API_URL is set; otherwise the mock
// backend served by this app (src/app/api/mock), which reads src/mocks/data.
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api/mock';
