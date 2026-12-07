export const ROLES = [
  'BUYER',
  'AGENT',
  'COMPANY_ADMIN',
  'SYSTEM_ADMIN',
] as const;

export type Role = (typeof ROLES)[number];

// Which registration flow a user started from. Stored in Clerk's
// unsafeMetadata, so the client can change it. It is only ever used to
// *skip* giving the BUYER role, never to grant one.
export type SignupIntent = 'BUYER' | 'AGENT' | 'COMPANY';

export type AuthUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  imageUrl?: string;
  role: Role | null;
};

export type AuthStatus = 'loading' | 'authed' | 'guest';

// What the server-side role bootstrap reports back after a fresh read.
export type AccountState = {
  role: Role | null;
  onboardingComplete: boolean;
};
