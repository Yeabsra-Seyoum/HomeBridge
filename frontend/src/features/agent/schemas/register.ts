import { z } from 'zod';
import {
  emailSchema,
  passwordSchema,
  phoneSchema,
} from '@/features/auth/schemas/register';

// Same rules as the buyer form, except the phone is required (companies call
// their agents to confirm them) and the agent must pick a company.
export const agentRegisterSchema = z.object({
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
  companyId: z.string().min(1, 'Choose the company you work for'),
  terms: z.literal(true, { error: 'Accept the Terms to continue' }),
});

export type AgentRegisterValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  companyId: string;
  terms: boolean;
};

export type AgentRegisterField = keyof AgentRegisterValues;
