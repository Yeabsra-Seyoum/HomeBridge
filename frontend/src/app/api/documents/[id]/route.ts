import { backendFetch } from '@/features/auth/server/backend';
import { getServerToken } from '@/lib/server/api';

/**
 * Opens a private document in a new tab. The backend checks that the user is
 * an admin or the owner, and gives a link that works for a few minutes.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const token = await getServerToken();
  if (!token) return new Response('Please log in first.', { status: 401 });

  const result = await backendFetch<{ url: string | null }>(
    `media/${encodeURIComponent(id)}`,
    { token },
  );
  if (!result.ok || !result.data.url) {
    return new Response('This document could not be opened.', {
      status: result.ok ? 404 : result.status || 502,
    });
  }
  return new Response(null, {
    status: 302,
    headers: { Location: result.data.url, 'Cache-Control': 'no-store' },
  });
}
