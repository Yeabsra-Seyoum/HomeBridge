import { z } from 'zod';

export const EMAIL_MESSAGE = 'Enter a valid email, like name@example.com';
export const PASSWORD_MESSAGE =
  'Use at least 8 characters, including a number or symbol.';

// A password is rejected when it is short or made of letters only. Checked on
// submit only; nothing turns red while the buyer types.
export const passwordSchema = z
  .string()
  .min(8, PASSWORD_MESSAGE)
  .max(128, 'Use 128 characters or fewer')
  .refine((value) => /[^\p{L}]/u.test(value), PASSWORD_MESSAGE);

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email')
  .pipe(z.email(EMAIL_MESSAGE));

// Ethiopian mobile numbers: 9 digits starting with 9 (Ethio Telecom) or
// 7 (Safaricom), typed after the +251 prefix. A leading 0 is dropped.
export function normalisePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  const withoutCountry = digits.startsWith('251') ? digits.slice(3) : digits;
  return withoutCountry.replace(/^0/, '');
}

export const phoneSchema = z
  .string()
  .transform(normalisePhone)
  .refine(
    (digits) => digits === '' || /^[79]\d{8}$/.test(digits),
    'Enter an Ethiopian mobile number, like 91 234 5678',
  );

export const registerSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'Enter your first name')
    .max(50, 'Use 50 characters or fewer'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Enter your last name')
    .max(50, 'Use 50 characters or fewer'),
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  terms: z.literal(true, { error: 'Accept the Terms to continue' }),
});

export type RegisterValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  terms: boolean;
};

export type RegisterField = keyof RegisterValues;
