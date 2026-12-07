import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export const COMPANY_LISTING_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'totalPrice',
  'sizeM2',
] as const;
export type CompanyListingSortField =
  (typeof COMPANY_LISTING_SORT_FIELDS)[number];

export class ListCompanyListingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: COMPANY_LISTING_SORT_FIELDS,
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(COMPANY_LISTING_SORT_FIELDS)
  sortBy?: CompanyListingSortField = 'createdAt';
}
