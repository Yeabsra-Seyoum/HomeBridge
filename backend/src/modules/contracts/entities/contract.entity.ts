import { BaseEntity } from '../../../database/entities/base.entity';
import { ContractStatus } from '../../../common/enums';

export class Contract extends BaseEntity {
  listingId: string;
  buyerId: string;
  agentId: string;
  companyId?: string;
  salePrice: number;
  depositAmount: number;
  terms: string;
  documentUrl?: string;
  status: ContractStatus;
}
