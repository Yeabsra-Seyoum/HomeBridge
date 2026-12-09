import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { PaymentStatus } from '../../../generated/prisma/enums';

export const PAYMENT_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'amount',
  'status',
] as const;
export type PaymentSortField = (typeof PAYMENT_SORT_FIELDS)[number];

export class ListPaymentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PaymentStatus })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @ApiPropertyOptional({ enum: PAYMENT_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(PAYMENT_SORT_FIELDS)
  sortBy?: PaymentSortField = 'createdAt';
}
