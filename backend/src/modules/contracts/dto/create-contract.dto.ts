import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ContractType } from '../../../generated/prisma/enums';

export class CreateContractDto {
  @ApiProperty({ enum: ContractType, example: ContractType.RESERVATION })
  @IsEnum(ContractType)
  @IsNotEmpty()
  type: ContractType;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  @IsNotEmpty()
  listingId: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440001' })
  @IsUUID()
  @IsNotEmpty()
  buyerId: string;

  @ApiProperty({ example: 6000000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  agreedPrice: number;

  @ApiProperty({
    example: 'Standard reservation agreement subject to title verification.',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(10000)
  terms: string;
}
