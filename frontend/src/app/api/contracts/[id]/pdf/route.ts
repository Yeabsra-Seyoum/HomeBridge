// Streams the backend-generated contract PDF to the browser. The JWT lives
// in an httpOnly cookie, so the browser cannot call GET /contracts/:id/pdf on
// the NestJS API directly; this route attaches the token server-side.
import { cookies } from 'next/headers';
import { AUTH_API_URL } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIES.access)?.value;
  if (!token) {
    return new Response('Sign in to download this contract.', {
      status: 401,
    });
  }
  try {
    const upstream = await fetch(
      `${AUTH_API_URL}/contracts/${id}/pdf`,
      { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' },
    );
    if (!upstream.ok || !upstream.body) {
      return new Response('The contract PDF is unavailable.', {
        status: upstream.status === 404 ? 404 : 502,
      });
    }
    return new Response(upstream.body, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="contract-${id}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new Response('The contract PDF is unavailable.', { status: 502 });
  }
}
