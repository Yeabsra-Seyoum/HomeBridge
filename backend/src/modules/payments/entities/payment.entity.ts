import { BaseEntity } from '../../../database/entities/base.entity';

export enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export class Payment extends BaseEntity {
  contractId?: string;
  userId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  transactionReference: string;
  status: PaymentStatus;
}
