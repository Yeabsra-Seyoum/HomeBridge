// Returns `next` only if it is a path on this site that is safe to send the
// user to after signing in; otherwise null. Blocks open redirects
// ("//evil.com", "/\\evil.com", "https://…", "javascript:…") and paths that
// would land back on the auth screens.

const AUTH_PATHS = [
  '/login',
  '/register',
  '/forgot-password',
  '/sso-callback',
  '/continue',
];

export function safeNext(next: string | null | undefined): string | null {
  if (!next || typeof next !== 'string') return null;

  const value = next.trim();
  if (value.length === 0 || value.length > 2048) return null;

  // Browsers treat backslashes like slashes, and control characters can hide
  // a second slash, so reject both outright.
  if (value.includes('\\') || hasControlCharacter(value)) return null;
  if (!value.startsWith('/') || value.startsWith('//')) return null;

  // Decode once to catch encoded tricks such as /%2F%2Fevil.com.
  try {
    const decoded = decodeURIComponent(value);
    if (decoded.startsWith('//') || decoded.includes('\\')) return null;
  } catch {
    return null;
  }

  const pathname = value.split(/[?#]/)[0].toLowerCase();
  const isAuthPath = AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  if (isAuthPath) return null;

  return value;
}

function hasControlCharacter(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}
