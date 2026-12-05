import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreatePaymentDto {
  @ApiPropertyOptional({ example: 'ctr_123456789' })
  @IsOptional()
  @IsString()
  contractId?: string;

  @ApiProperty({ example: 45000 })
  @IsNumber()
  @Min(1)
  amount: number;

  @ApiPropertyOptional({ default: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @ApiProperty({ example: 'STRIPE_CARD' })
  @IsString()
  @IsNotEmpty()
  paymentMethod: string;
}
