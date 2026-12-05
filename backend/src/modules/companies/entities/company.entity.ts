import { BaseEntity } from '../../../database/entities/base.entity';
import { VerificationStatus } from '../../../common/enums';

export class Company extends BaseEntity {
  name: string;
  legalName: string;
  registrationNumber: string;
  email: string;
  phone: string;
  website?: string;
  address: string;
  logoUrl?: string;
  verificationStatus: VerificationStatus;
}
