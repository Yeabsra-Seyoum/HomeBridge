import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export const COMPANY_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'legalName',
] as const;
export type CompanySortField = (typeof COMPANY_SORT_FIELDS)[number];

export class ListCompaniesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Matches company legal name, address, or contact email',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: COMPANY_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(COMPANY_SORT_FIELDS)
  sortBy?: CompanySortField = 'createdAt';
}
