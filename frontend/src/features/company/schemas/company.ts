import { z } from 'zod';
import {
  emailSchema,
  normalisePhone,
  passwordSchema,
  phoneSchema,
} from '@/features/auth/schemas/register';

export const ALLOWED_PROOF_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
] as const;

export const MAX_PROOF_BYTES = 10 * 1024 * 1024; // 10 MB (CI-004 / OQ-02)

const requiredPhoneSchema = z
  .string()
  .transform(normalisePhone)
  .refine(
    (digits) => digits.length >= 8 && digits.length <= 10 && /^\d+$/.test(digits),
    'Enter a valid Ethiopian phone number, like 11 662 4890',
  );

export const companyContactSchema = z.object({
  address: z
    .string()
    .trim()
    .min(5, 'Enter your full business address')
    .max(200, 'Business address must be 200 characters or fewer'),
  contactEmail: emailSchema,
  contactPhone: requiredPhoneSchema,
});

export type CompanyContactValues = {
  address: string;
  contactEmail: string;
  contactPhone: string;
};

export const companyRegisterSchema = z.object({
  legalName: z
    .string()
    .trim()
    .min(2, 'Enter the legal company name')
    .max(120, 'Legal company name must be 120 characters or fewer'),
  registrationNumber: z
    .string()
    .trim()
    .min(3, 'Enter the company registration number')
    .max(60, 'Registration number must be 60 characters or fewer'),
  address: z
    .string()
    .trim()
    .min(5, 'Enter the business address')
    .max(200, 'Business address must be 200 characters or fewer'),
  contactEmail: emailSchema,
  contactPhone: requiredPhoneSchema,
});

export type CompanyRegisterValues = {
  legalName: string;
  registrationNumber: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
};

// The person who manages the company account signs in with these.
export const companyAccountSchema = z.object({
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
  phone: phoneSchema.refine(
    (digits) => digits !== '',
    'Enter your mobile number, like 91 234 5678',
  ),
  password: passwordSchema,
  terms: z.literal(true, { error: 'Accept the Terms to continue' }),
});

export type CompanyAccountValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  terms: boolean;
};

export const companySignUpSchema = companyAccountSchema.extend(
  companyRegisterSchema.shape,
);

export type CompanySignUpValues = CompanyAccountValues & CompanyRegisterValues;
export type CompanySignUpField = keyof CompanySignUpValues;

export function validateProofFile(file: File | null): string | undefined {
  if (!file) {
    return 'Upload a proof-of-registration document (PDF, JPG, or PNG).';
  }
  const hasAllowedType = (ALLOWED_PROOF_MIME_TYPES as readonly string[]).includes(
    file.type,
  );
  const hasAllowedExt = /\.(pdf|jpe?g|png)$/i.test(file.name);
  if (!hasAllowedType && !hasAllowedExt) {
    return 'Unsupported file type. Upload a PDF, JPG, or PNG file.';
  }
  if (file.size > MAX_PROOF_BYTES) {
    return 'File exceeds the 10 MB limit. Upload a smaller document.';
  }
  return undefined;
}
