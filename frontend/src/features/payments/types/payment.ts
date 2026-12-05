// Mirrors the PaymentStatus enum in the backend Prisma schema
// (feature/backend-setup). PAID means the buyer paid; VERIFIED means the
// company confirmed it received the money.
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'VERIFIED';
