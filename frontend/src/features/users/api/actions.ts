'use server';
// Profile mutations: PATCH /users/me updates the signed-in user's name and
// phone. Email is the login identifier and cannot be changed here.
import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';

export type UpdateProfileResult =
  | { ok: true }
  | { ok: false; field?: 'fullName' | 'phone'; message: string };

export async function updateProfile(input: {
  fullName: string;
  phone?: string;
}): Promise<UpdateProfileResult> {
  const fullName = input.fullName.trim();
  if (fullName.length < 2) {
    return { ok: false, field: 'fullName', message: 'Enter your full name.' };
  }
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIES.access)?.value;
  if (!token) {
    return { ok: false, message: 'Your session ended. Sign in and try again.' };
  }
  const phone = input.phone?.trim();
  const result = await backendFetch('users/me', {
    method: 'PATCH',
    token,
    body: {
      fullName,
      phone: phone ? `+251${phone.replace(/\D/g, '').replace(/^(251|0)/, '')}` : null,
    },
  });
  if (result.ok) return { ok: true };
  if (result.status === 0) return { ok: false, message: result.message };
  return {
    ok: false,
    field: 'phone',
    message: result.details?.[0] ?? 'We could not save your profile.',
  };
}
