import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export const AGENT_LISTING_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'totalPrice',
  'sizeM2',
] as const;
export type AgentListingSortField = (typeof AGENT_LISTING_SORT_FIELDS)[number];

export class ListAgentListingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: AGENT_LISTING_SORT_FIELDS,
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(AGENT_LISTING_SORT_FIELDS)
  sortBy?: AgentListingSortField = 'createdAt';
}
