import { BaseEntity } from '../../../database/entities/base.entity';
import { ListingStatus } from '../../../common/enums';

export class Listing extends BaseEntity {
  title: string;
  description: string;
  price: number;
  currency: string;
  propertyType: string;
  bedrooms: number;
  bathrooms: number;
  squareMeters: number;
  address: string;
  city: string;
  country: string;
  images: string[];
  features: string[];
  status: ListingStatus;
  agentId: string;
  companyId?: string;
}
