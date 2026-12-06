import type { z } from 'zod';

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

// First message per field from a failed zod parse.
export function fieldErrorsFrom<K extends string>(
  error: z.ZodError,
): FieldErrors<K> {
  const errors: FieldErrors<K> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as K | undefined;
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}

// Moves focus (and the scroll position) to the first field with an error,
// in the order the fields appear on screen.
export function focusFirstError<K extends string>(
  order: readonly K[],
  errors: FieldErrors<K>,
  idFor: (field: K) => string,
) {
  const first = order.find((field) => errors[field]);
  if (!first) return;
  const element = document.getElementById(idFor(first));
  element?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  element?.focus({ preventScroll: true });
}
