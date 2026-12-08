// Turns a failed backend auth call into what the user sees: a message next to
// a field, or a banner above the form. Copy follows the design spec: say what
// to do, never blame, and never reveal whether an email has an account on
// login.

export type AuthErrorField =
  'firstName' | 'lastName' | 'email' | 'phone' | 'password';

export type BannerKind =
  'email-in-use' | 'wrong-credentials' | 'too-many-attempts' | 'generic';

export type AuthErrorView =
  | { type: 'field'; field: AuthErrorField; message: string }
  | { type: 'banner'; kind: BannerKind; message: string };

export const GENERIC_ERROR = 'Something went wrong on our side. Try again.';

type Failure = { status: number; message: string; details?: string[] };

// class-validator messages start with the property name ("email must be an
// email"), which tells us the field.
const PROPERTY_TO_FIELD: [string, AuthErrorField][] = [
  ['fullName', 'firstName'],
  ['email', 'email'],
  ['phone', 'phone'],
  ['password', 'password'],
];

const FIELD_MESSAGES: Record<AuthErrorField, string> = {
  firstName: 'Use between 2 and 120 characters for your name.',
  lastName: 'Use between 2 and 120 characters for your name.',
  email: 'Enter a valid email, like name@example.com',
  phone: 'Enter an Ethiopian mobile number, like 91 234 5678',
  password: 'Use 8 to 128 characters, including a number or symbol.',
};

export function mapAuthError(
  error: Failure,
  context: 'sign-up' | 'sign-in',
): AuthErrorView {
  const { status, message } = error;

  if (status === 0) return { type: 'banner', kind: 'generic', message };

  if (status === 429) {
    return {
      type: 'banner',
      kind: 'too-many-attempts',
      message: 'Too many attempts. Wait a few minutes and try again.',
    };
  }

  if (context === 'sign-in' && status === 401) {
    if (/deactivated/i.test(message)) {
      return {
        type: 'banner',
        kind: 'generic',
        message: 'This account has been deactivated. Contact support for help.',
      };
    }
    return {
      type: 'banner',
      kind: 'wrong-credentials',
      message: 'Email or password is incorrect.',
    };
  }

  if (context === 'sign-up' && status === 409) {
    return {
      type: 'banner',
      kind: 'email-in-use',
      message: 'An account with this email already exists.',
    };
  }

  if (status === 400) {
    const first = error.details?.[0] ?? message;
    const match = PROPERTY_TO_FIELD.find(([property]) =>
      first.startsWith(property),
    );
    if (match) {
      const field = match[1];
      return { type: 'field', field, message: FIELD_MESSAGES[field] };
    }
  }

  return { type: 'banner', kind: 'generic', message: GENERIC_ERROR };
}
