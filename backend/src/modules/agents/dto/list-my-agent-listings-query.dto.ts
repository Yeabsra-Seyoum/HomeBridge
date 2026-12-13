import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ListingState } from '../../../generated/prisma/client';
import { ListAgentListingsQueryDto } from './list-agent-listings-query.dto';

export class ListMyAgentListingsQueryDto extends ListAgentListingsQueryDto {
  @ApiPropertyOptional({
    enum: ListingState,
    description: 'Filter own listings by review state',
  })
  @IsOptional()
  @IsEnum(ListingState)
  state?: ListingState;

  @ApiPropertyOptional({
    description: 'Matches listing title, city, subCity, or areaOrAddress',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  search?: string;
}
