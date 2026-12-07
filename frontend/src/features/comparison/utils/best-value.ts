/**
 * best-value.ts — Determine which column in the compare table holds the
 * "best" value for each numeric row.
 *
 * Rules:
 *   - Lowest is best for: price, pricePerSqm
 *   - Highest is best for: bedrooms, bathrooms, squareMeters, rating
 *   - No highlight on ties (two or more columns share the best value).
 *
 * Returns the index of the best column, or -1 when there is a tie or fewer
 * than 2 non-null values.
 */

export type BestDirection = 'low' | 'high';

export function bestValueIndex(
  values: (number | null | undefined)[],
  direction: BestDirection,
): number {
  const nums = values.map((v) => (v == null ? null : Number(v)));
  const valid = nums.filter((n): n is number => n !== null && isFinite(n));
  if (valid.length < 2) return -1;

  const target = direction === 'low' ? Math.min(...valid) : Math.max(...valid);
  const matches = nums.reduce<number[]>(
    (acc, n, i) => (n === target ? [...acc, i] : acc),
    [],
  );

  // Tie → no winner
  return matches.length === 1 ? matches[0] : -1;
}
