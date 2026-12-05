// Mirrors the PaymentStatus enum in the backend Prisma schema
// (feature/backend-setup). PAID means the buyer paid; VERIFIED means the
// company confirmed it received the money.
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'VERIFIED';

export type PaymentMethod = 'TELEBIRR' | 'CBE_BIRR' | 'CARD' | 'BANK_TRANSFER';

// Follows the backend Payment model. method, phoneNumber, reference and
// failureReason are not in the backend schema yet.
export type Payment = {
  id: string;
  contractId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: PaymentMethod;
  phoneNumber?: string;
  reference: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
};
