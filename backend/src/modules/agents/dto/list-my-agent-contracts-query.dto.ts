import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { ContractState, ContractType } from '../../../generated/prisma/client';

export const AGENT_CONTRACT_SORT_FIELDS = ['createdAt', 'updatedAt'] as const;
export type AgentContractSortField =
  (typeof AGENT_CONTRACT_SORT_FIELDS)[number];

export class ListMyAgentContractsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: ContractState,
    description: 'Filter contracts by lifecycle state',
  })
  @IsOptional()
  @IsEnum(ContractState)
  state?: ContractState;

  @ApiPropertyOptional({
    enum: ContractType,
    description: 'Filter contracts by type (RESERVATION or PURCHASE)',
  })
  @IsOptional()
  @IsEnum(ContractType)
  type?: ContractType;

  @ApiPropertyOptional({
    enum: AGENT_CONTRACT_SORT_FIELDS,
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(AGENT_CONTRACT_SORT_FIELDS)
  sortBy?: AgentContractSortField = 'createdAt';
}
