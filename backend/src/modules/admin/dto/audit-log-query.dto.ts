import { ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Accepts ISO dates; a bare toDate (YYYY-MM-DD) covers that whole day.
 * Reads the raw input: implicit conversion has already turned it into a
 * Date (midnight) by the time `value` arrives.
 */
const toDate =
  (endOfDay: boolean) =>
  ({ obj, key }: { obj: Record<string, unknown>; key: string }) => {
    const raw = obj[key];
    if (typeof raw !== 'string') return raw;
    const date = new Date(
      endOfDay && DATE_ONLY.test(raw) ? `${raw}T23:59:59.999Z` : raw,
    );
    return Number.isNaN(date.getTime()) ? raw : date;
  };

export class AuditLogQueryDto extends PickType(PaginationQueryDto, [
  'page',
  'limit',
] as const) {
  @ApiPropertyOptional({
    description: 'Listing, Company, User, Agent…',
    example: 'Listing',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  entityType?: string;

  @ApiPropertyOptional({ description: 'ID of the changed record' })
  @IsOptional()
  @IsUUID()
  entityId?: string;

  @ApiPropertyOptional({ description: 'User who made the change' })
  @IsOptional()
  @IsUUID()
  actorId?: string;

  @ApiPropertyOptional({ example: 'LISTING_APPROVED' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  action?: string;

  @ApiPropertyOptional({
    description: 'From this moment (inclusive), ISO 8601',
    example: '2026-12-01',
  })
  @IsOptional()
  @Transform(toDate(false))
  @IsDate({ message: 'fromDate must be a valid ISO 8601 date' })
  fromDate?: Date;

  @ApiPropertyOptional({
    description:
      'Up to this moment (inclusive); a bare date covers the whole day',
    example: '2026-12-31',
  })
  @IsOptional()
  @Transform(toDate(true))
  @IsDate({ message: 'toDate must be a valid ISO 8601 date' })
  toDate?: Date;
}
