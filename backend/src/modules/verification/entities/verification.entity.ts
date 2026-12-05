import { BaseEntity } from '../../../database/entities/base.entity';
import { VerificationStatus } from '../../../common/enums';

export enum VerificationType {
  GOVERNMENT_ID = 'GOVERNMENT_ID',
  REAL_ESTATE_LICENSE = 'REAL_ESTATE_LICENSE',
  COMPANY_REGISTRATION = 'COMPANY_REGISTRATION',
}

export class VerificationRequest extends BaseEntity {
  userId: string;
  companyId?: string;
  type: VerificationType;
  documentUrls: string[];
  status: VerificationStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: Date;
}
