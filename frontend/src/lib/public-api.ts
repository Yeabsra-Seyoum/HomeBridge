// The NestJS API as the browser sees it. Public endpoints and the chat socket
// use it directly; everything that needs a session goes through the server.
export const PUBLIC_API_URL = (
  (process.env.NEXT_PUBLIC_API_URL?.startsWith('http')
    ? process.env.NEXT_PUBLIC_API_URL
    : process.env.BACKEND_API_URL) || 'http://localhost:4000/api/v1'
).replace(/\/$/, '');

/** Socket.IO namespaces sit at the origin, outside the API prefix. */
export const CHAT_SOCKET_URL = `${new URL(PUBLIC_API_URL).origin}/chat`;

export type PublicResult<T> =
  | { ok: true; data: T }
  // status 0: the API could not be reached.
  | { ok: false; status: number; message: string };

const UNREACHABLE =
  "We couldn't reach HomeBridge. Check your connection and try again.";

/** Calls a public endpoint, from the server or from the browser. */
export async function publicFetch<T>(
  path: string,
  init: { method?: 'GET' | 'POST'; body?: unknown } = {},
): Promise<PublicResult<T>> {
  try {
    const response = await fetch(`${PUBLIC_API_URL}/${path}`, {
      method: init.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(init.body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
    });
    const json = (await response.json().catch(() => null)) as {
      data?: T;
      message?: string | string[];
    } | null;
    if (response.ok && json?.data !== undefined) {
      return { ok: true, data: json.data };
    }
    const message = Array.isArray(json?.message)
      ? json.message[0]
      : json?.message;
    return {
      ok: false,
      status: response.status,
      message:
        response.status < 500 && message
          ? message
          : 'Something went wrong on our side. Try again.',
    };
  } catch {
    return { ok: false, status: 0, message: UNREACHABLE };
  }
}
