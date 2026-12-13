import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { FinishingLevel, PropertyType } from '../../../generated/prisma/enums';

export const MAX_LISTING_IMAGES = 20;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateListingDto {
  @ApiProperty({ example: 'Modern 3-bedroom apartment near Bole Medhanialem' })
  @Transform(trim)
  @IsString()
  @MinLength(6)
  @MaxLength(150)
  title: string;

  @ApiProperty({ example: 'Bright corner unit with a city view...' })
  @Transform(trim)
  @IsString()
  @MinLength(20)
  @MaxLength(5000)
  description: string;

  @ApiProperty({ enum: PropertyType, example: PropertyType.APARTMENT })
  @IsEnum(PropertyType)
  propertyType: PropertyType;

  @ApiProperty({ example: 'Addis Ababa' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @ApiProperty({ example: 'Bole' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  subCity: string;

  @ApiProperty({ example: 'Near Bole Medhanialem church' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  areaOrAddress: string;

  @ApiProperty({ example: 3 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  bedrooms: number;

  @ApiProperty({ example: 2 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  bathrooms: number;

  @ApiProperty({ example: 145.5, description: 'Size in m²' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(99_999_999)
  sizeM2: number;

  @ApiProperty({ example: 6500000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999_999_999_999)
  totalPrice: number;

  @ApiPropertyOptional({ example: 'ETB', default: 'ETB' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @Matches(/^[A-Z]{3}$/, { message: 'currency must be a 3-letter code' })
  currency?: string;

  @ApiProperty({ example: '30% down payment, the rest over 24 months' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  paymentTerms: string;

  @ApiProperty({ enum: FinishingLevel, example: FinishingLevel.FULLY_FINISHED })
  @IsEnum(FinishingLevel)
  finishingLevel: FinishingLevel;

  @ApiPropertyOptional({
    type: [String],
    description: 'Image file references, in gallery order',
    example: ['listings/abc/cover.jpg'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_LISTING_IMAGES)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(1000, { each: true })
  images?: string[];

  @ApiPropertyOptional({
    description:
      'COMPANY only: the agent (from your roster) responsible for this listing. Agents are always assigned to their own listings.',
  })
  @IsOptional()
  @IsUUID()
  agentId?: string;
}
