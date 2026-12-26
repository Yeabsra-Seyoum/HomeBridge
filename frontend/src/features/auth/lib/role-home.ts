import type { Role } from '../../../types/auth';

// Where everyone lands after signing in or registering, whatever their role,
// verification or onboarding state, or the page they came from.
export const AFTER_AUTH_PATH = '/';

// Each role's own dashboard, opened from the menu.
export const ROLE_HOME: Record<Role, string> = {
  BUYER: '/listings',
  AGENT: '/agent/listings',
  COMPANY: '/company',
  ADMIN: '/admin',
};

// The path each role's own pages live under. Used by the route guard.
export const ROLE_AREA: Record<Role, string[]> = {
  BUYER: [
    '/recommendations',
    '/saved',
    '/contracts',
    '/messages',
    '/payments',
    '/preferences',
  ],
  AGENT: ['/agent'],
  COMPANY: ['/company'],
  ADMIN: ['/admin'],
};
