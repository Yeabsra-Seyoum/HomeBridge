import { z } from 'zod';
import { emailSchema, passwordSchema } from './register';

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password'),
});

export type LoginValues = { email: string; password: string };

export const resetEmailSchema = z.object({ email: emailSchema });

export const newPasswordSchema = z.object({ password: passwordSchema });

export const CODE_LENGTH = 6;
