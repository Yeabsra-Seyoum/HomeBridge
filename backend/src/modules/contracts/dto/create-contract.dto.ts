import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateContractDto {
  @ApiProperty({ example: 'lst_123456789' })
  @IsString()
  @IsNotEmpty()
  listingId: string;

  @ApiProperty({ example: 'usr_buyer_123' })
  @IsString()
  @IsNotEmpty()
  buyerId: string;

  @ApiProperty({ example: 450000 })
  @IsNumber()
  @Min(0)
  salePrice: number;

  @ApiProperty({ example: 45000 })
  @IsNumber()
  @Min(0)
  depositAmount: number;

  @ApiProperty({
    example: 'Standard purchase agreement subject to inspection.',
  })
  @IsString()
  @IsNotEmpty()
  terms: string;

  @ApiPropertyOptional({
    example: 'https://cdn.homebridge.com/contracts/doc1.pdf',
  })
  @IsOptional()
  @IsString()
  documentUrl?: string;
}
