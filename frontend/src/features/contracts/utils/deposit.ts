// The backend has no deposit field yet. Until it does, the deposit is 10% of
// the agreed price.
export const DEPOSIT_RATE = 0.1;

export function depositFor(agreedPrice: number) {
  return Math.round(agreedPrice * DEPOSIT_RATE);
}
