import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export const AGENT_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'fullName',
] as const;
export type AgentSortField = (typeof AGENT_SORT_FIELDS)[number];

export class ListAgentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter verified agents by affiliated company ID',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  companyId?: string;

  @ApiPropertyOptional({
    description: 'Matches agent full name, email, or affiliated company name',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: AGENT_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(AGENT_SORT_FIELDS)
  sortBy?: AgentSortField = 'createdAt';
}
