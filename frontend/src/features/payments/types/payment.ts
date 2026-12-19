// Follows the backend Payment model. method, phoneNumber and reference are
// presentation-only fields: the backend records the amount, currency and
// status, so they may be absent for backend-sourced rows.
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'VERIFIED';
export type PaymentMethod = 'TELEBIRR' | 'CBE_BIRR' | 'CARD' | 'BANK_TRANSFER';
export type Payment = {
  id: string;
  contractId: string | null;
  listingId?: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method?: PaymentMethod;
  phoneNumber?: string;
  reference?: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
};
