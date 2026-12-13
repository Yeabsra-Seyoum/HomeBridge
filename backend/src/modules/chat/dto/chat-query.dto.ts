import { ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class ConversationsQueryDto extends PickType(PaginationQueryDto, [
  'page',
  'limit',
] as const) {}

export class MessagesQueryDto extends PickType(PaginationQueryDto, [
  'page',
  'limit',
] as const) {
  @ApiPropertyOptional({
    description:
      'Only messages sent before this time (ISO 8601). Use the oldest loaded message to fetch older history.',
    example: '2026-12-07T10:00:00.000Z',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  before?: Date;
}
