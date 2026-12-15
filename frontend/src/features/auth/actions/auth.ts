'use server';

import { cookies } from 'next/headers';
import type { AccountState } from '@/types/auth';
import {
  backendFetch,
  type BackendTokens,
  type BackendUser,
} from '../server/backend';
import {
  SESSION_COOKIES,
  clearSession,
  isOnboarded,
  markOnboarded,
  toAuthUser,
  writeTokens,
} from '../server/session';
import { decodeToken } from '../lib/jwt';
import { PROOF_PENDING } from '@/features/company/lib/proof';

// Login, sign-up and logout run here, on the server, so the tokens the
// backend returns go straight into httpOnly cookies and never pass through
// page scripts.

export type AuthFailure = {
  status: number;
  message: string;
  details?: string[];
};

export type AuthResult =
  { ok: true; account: AccountState } | { ok: false; error: AuthFailure };

type AuthResponse = BackendTokens & { user: BackendUser };

async function startSession(
  path: string,
  body: Record<string, unknown>,
): Promise<AuthResult> {
  const result = await backendFetch<AuthResponse>(path, {
    method: 'POST',
    body,
  });
  if (!result.ok) {
    const { status, message, details } = result;
    return { ok: false, error: { status, message, details } };
  }

  const jar = await cookies();
  writeTokens(jar, result.data);
  const user = result.data.user;
  return {
    ok: true,
    account: {
      role: toAuthUser(user).role,
      onboardingComplete: isOnboarded(
        user,
        jar.get(SESSION_COOKIES.onboarded)?.value,
      ),
    },
  };
}

export async function login(values: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  return startSession('auth/login', {
    email: values.email,
    password: values.password,
  });
}

export async function registerBuyer(values: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<AuthResult> {
  return startSession('auth/register/buyer', {
    fullName: values.fullName,
    email: values.email,
    password: values.password,
    ...(values.phone ? { phone: values.phone } : {}),
  });
}

// The agent joins an approved company; the company then confirms them.
export async function registerAgent(values: {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  companyId: string;
}): Promise<AuthResult> {
  return startSession('auth/register/agent', {
    fullName: values.fullName,
    email: values.email,
    password: values.password,
    phone: values.phone,
    companyId: values.companyId,
  });
}

// The backend needs a proof document reference to create the company, but
// files can only be uploaded once the account exists. The company is created
// with this placeholder, then the real document is uploaded and submitted
// with submitVerification().
export async function registerCompany(values: {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  legalName: string;
  registrationNumber: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
}): Promise<AuthResult> {
  return startSession('auth/register/company', {
    ...values,
    proofDocumentRef: PROOF_PENDING,
  });
}

// Revokes the tokens on the backend (best effort) and always clears the
// cookies, so the user is signed out here even if the backend is down.
export async function logout(): Promise<void> {
  const jar = await cookies();
  const accessToken = jar.get(SESSION_COOKIES.access)?.value;
  const refreshToken = jar.get(SESSION_COOKIES.refresh)?.value;
  if (accessToken) {
    await backendFetch('auth/logout', {
      method: 'POST',
      token: accessToken,
      body: refreshToken ? { refreshToken } : {},
    });
  }
  clearSession(jar);
}

// Marks onboarding as done (answered or skipped) on this device, so returning
// buyers skip the quiz even while preferences are saved to the mock API.
export async function completeOnboarding(): Promise<{ ok: boolean }> {
  const jar = await cookies();
  const claims = decodeToken(jar.get(SESSION_COOKIES.access)?.value);
  if (!claims || claims.role !== 'BUYER') return { ok: false };
  markOnboarded(jar, claims.sub);
  return { ok: true };
}
