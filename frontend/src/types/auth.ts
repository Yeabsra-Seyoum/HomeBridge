// Roles exactly as the NestJS backend names them (backend Role enum).
export const ROLES = ['BUYER', 'AGENT', 'COMPANY', 'ADMIN'] as const;

export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return (
    typeof value === 'string' && (ROLES as readonly string[]).includes(value)
  );
}

export type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  imageUrl?: string;
  role: Role | null;
};

export type AuthStatus = 'loading' | 'authed' | 'guest';

// Where a signed-in user stands, used to pick their landing page.
export type AccountState = {
  role: Role | null;
  onboardingComplete: boolean;
};

// What /api/auth/session returns to the browser.
export type SessionPayload =
  | {
      user: AuthUser;
      accessToken: string;
      onboardingComplete: boolean;
    }
  | { user: null; accessToken: null; onboardingComplete: false };
