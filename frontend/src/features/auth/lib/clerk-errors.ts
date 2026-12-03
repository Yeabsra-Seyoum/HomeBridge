import { isClerkAPIResponseError } from '@clerk/nextjs/errors';

// Turns a Clerk error into what the buyer sees: a message next to a field, or
// a banner above the form. Copy follows the design spec: say what to do, never
// blame, and never reveal whether an email has an account on login.

export type AuthField =
  'firstName' | 'lastName' | 'email' | 'phone' | 'password' | 'terms' | 'code';

export type BannerKind =
  | 'email-in-use'
  | 'wrong-credentials'
  | 'google-only'
  | 'too-many-attempts'
  | 'code-expired'
  | 'not-allowed'
  | 'generic';

export type AuthErrorView =
  | { type: 'field'; field: AuthField; message: string }
  | { type: 'banner'; kind: BannerKind; message: string; minutes?: number };

export const GENERIC_ERROR = 'Something went wrong on our side. Try again.';

const PARAM_TO_FIELD: Record<string, AuthField> = {
  email_address: 'email',
  identifier: 'email',
  password: 'password',
  first_name: 'firstName',
  last_name: 'lastName',
  legal_accepted: 'terms',
  code: 'code',
};

function minutesFrom(seconds: unknown) {
  return typeof seconds === 'number' && seconds > 0
    ? Math.max(1, Math.ceil(seconds / 60))
    : undefined;
}

// Clerk only sometimes says how long to wait; show minutes only when it does.
function tooManyAttempts(minutes: number | undefined): AuthErrorView {
  return {
    type: 'banner',
    kind: 'too-many-attempts',
    minutes,
    message: minutes
      ? `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`
      : 'Too many attempts. Wait a few minutes and try again.',
  };
}

export function mapClerkError(
  error: unknown,
  context: 'sign-up' | 'sign-in' | 'code' | 'reset',
): AuthErrorView {
  if (!isClerkAPIResponseError(error)) {
    return { type: 'banner', kind: 'generic', message: GENERIC_ERROR };
  }

  if (error.status === 429)
    return tooManyAttempts(minutesFrom(error.retryAfter));

  const first = error.errors[0];
  const code = first?.code ?? '';
  const meta = (first?.meta ?? {}) as { paramName?: string };
  const field = meta.paramName ? PARAM_TO_FIELD[meta.paramName] : undefined;

  switch (code) {
    case 'form_identifier_exists':
      return {
        type: 'banner',
        kind: 'email-in-use',
        message: 'An account with this email already exists.',
      };
    case 'form_identifier_not_found':
    case 'form_password_incorrect':
      return context === 'reset' && code === 'form_identifier_not_found'
        ? {
            type: 'field',
            field: 'email',
            message: "We couldn't find an account with this email.",
          }
        : {
            type: 'banner',
            kind: 'wrong-credentials',
            message: 'Email or password is incorrect.',
          };
    case 'strategy_for_user_invalid':
      return {
        type: 'banner',
        kind: 'google-only',
        message: 'This account uses Google sign-in.',
      };
    case 'user_locked':
    case 'too_many_requests':
    case 'verification_failed':
      return tooManyAttempts(minutesFrom(error.retryAfter));
    case 'form_password_pwned':
      return {
        type: 'field',
        field: 'password',
        message:
          'This password has appeared in a data breach. Choose a different one.',
      };
    case 'form_password_length_too_short':
    case 'form_password_not_strong_enough':
    case 'form_password_validation_failed':
      return {
        type: 'field',
        field: 'password',
        message: 'Use at least 8 characters, including a number or symbol.',
      };
    case 'form_password_size_in_bytes_exceeded':
      return {
        type: 'field',
        field: 'password',
        message: 'Use a shorter password.',
      };
    case 'form_code_incorrect':
      return {
        type: 'field',
        field: 'code',
        message: 'That code is not right.',
      };
    case 'verification_expired':
      return {
        type: 'banner',
        kind: 'code-expired',
        message: 'This code has expired. We can send a new one.',
      };
    case 'form_param_format_invalid':
      if (field === 'email') {
        return {
          type: 'field',
          field: 'email',
          message: 'Enter a valid email, like name@example.com',
        };
      }
      break;
    case 'form_param_nil':
    case 'form_param_missing':
      if (field === 'terms') {
        return {
          type: 'field',
          field: 'terms',
          message: 'Accept the Terms to continue.',
        };
      }
      if (field)
        return { type: 'field', field, message: 'This field is required.' };
      break;
    case 'not_allowed_access':
    case 'identifier_not_allowed_access':
      return {
        type: 'banner',
        kind: 'not-allowed',
        message:
          "This email can't be used on HomeBridge. Contact support if you think this is a mistake.",
      };
  }

  return { type: 'banner', kind: 'generic', message: GENERIC_ERROR };
}
