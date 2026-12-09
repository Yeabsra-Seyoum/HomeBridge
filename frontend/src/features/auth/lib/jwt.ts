import { isRole, type Role } from '../../../types/auth.ts';

// Reads the claims of a backend JWT without checking its signature. Only for
// routing and display decisions (which page to show, when to refresh): the
// NestJS API verifies every token it is sent, so a forged one gets nowhere.

export type TokenClaims = {
  sub: string;
  email?: string;
  role: Role | null;
  companyId?: string;
  exp?: number;
  type?: 'access' | 'refresh';
};

export function decodeToken(
  token: string | null | undefined,
): TokenClaims | null {
  if (!token) return null;
  const part = token.split('.')[1];
  if (!part) return null;
  try {
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '=',
    );
    const json = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(padded), (char) => char.charCodeAt(0)),
      ),
    ) as Record<string, unknown>;
    if (typeof json.sub !== 'string') return null;
    return {
      sub: json.sub,
      email: typeof json.email === 'string' ? json.email : undefined,
      role: isRole(json.role) ? json.role : null,
      companyId:
        typeof json.companyId === 'string' ? json.companyId : undefined,
      exp: typeof json.exp === 'number' ? json.exp : undefined,
      type:
        json.type === 'access' || json.type === 'refresh'
          ? json.type
          : undefined,
    };
  } catch {
    return null;
  }
}

// True when the token is missing, unreadable, or expires within `marginSeconds`.
export function isExpiring(
  token: string | null | undefined,
  marginSeconds = 60,
): boolean {
  const exp = decodeToken(token)?.exp;
  if (!exp) return true;
  return exp * 1000 - Date.now() < marginSeconds * 1000;
}
