import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { ContractState, ContractType } from '../../../generated/prisma/enums';

export const CONTRACT_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'agreedPrice',
  'signedAt',
] as const;
export type ContractSortField = (typeof CONTRACT_SORT_FIELDS)[number];

export class ListContractsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ContractType })
  @IsOptional()
  @IsEnum(ContractType)
  type?: ContractType;

  @ApiPropertyOptional({ enum: ContractState })
  @IsOptional()
  @IsEnum(ContractState)
  state?: ContractState;

  @ApiPropertyOptional({ enum: CONTRACT_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(CONTRACT_SORT_FIELDS)
  sortBy?: ContractSortField = 'createdAt';
}
