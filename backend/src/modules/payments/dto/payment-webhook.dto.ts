import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaymentStatus } from '../../../generated/prisma/enums';

export const WEBHOOK_PAYMENT_STATUSES = [
  PaymentStatus.PAID,
  PaymentStatus.VERIFIED,
  PaymentStatus.FAILED,
] as const;

export type WebhookPaymentStatus = (typeof WEBHOOK_PAYMENT_STATUSES)[number];

export class PaymentWebhookDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  @IsNotEmpty()
  paymentId: string;

  @ApiProperty({ enum: WEBHOOK_PAYMENT_STATUSES, example: PaymentStatus.PAID })
  @IsNotEmpty()
  @IsIn(WEBHOOK_PAYMENT_STATUSES)
  status: WebhookPaymentStatus;

  @ApiPropertyOptional({ example: 'chapa_tx_987654321' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(200)
  gatewayRef?: string;

  @ApiPropertyOptional({ example: 'Gateway settlement confirmed' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class VerifyPaymentDto {
  @ApiPropertyOptional({ example: 'Manual bank transfer slip verified' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  reason?: string;
}
