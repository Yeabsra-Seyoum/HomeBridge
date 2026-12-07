import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { VerificationState } from '../../../generated/prisma/enums';

export const AGENT_ROSTER_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'verificationState',
] as const;
export type AgentRosterSortField = (typeof AGENT_ROSTER_SORT_FIELDS)[number];

export class ListCompanyAgentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: VerificationState })
  @IsOptional()
  @IsEnum(VerificationState)
  verificationState?: VerificationState;

  @ApiPropertyOptional({
    description: 'Matches agent full name, email, or phone',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    enum: AGENT_ROSTER_SORT_FIELDS,
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(AGENT_ROSTER_SORT_FIELDS)
  sortBy?: AgentRosterSortField = 'createdAt';
}
