import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PropertyType } from '../../../generated/prisma/enums';

/**
 * Every field is optional. Omitted fields keep their current value; send
 * null to clear a single value, or an empty array to clear a list.
 */
export class UpsertPreferencesDto {
  @ApiPropertyOptional({ example: 2000000, nullable: true, description: 'ETB' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999_999)
  budgetMin?: number | null;

  @ApiPropertyOptional({ example: 8000000, nullable: true, description: 'ETB' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999_999)
  budgetMax?: number | null;

  @ApiPropertyOptional({
    type: [String],
    example: ['Bole', 'Kirkos'],
    description: 'Preferred cities or sub-cities',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @Transform(({ value }) =>
    Array.isArray(value)
      ? [
          ...new Set(
            value.map((v: unknown) => (typeof v === 'string' ? v.trim() : v)),
          ),
        ]
      : value,
  )
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(100, { each: true })
  locations?: string[];

  @ApiPropertyOptional({
    enum: PropertyType,
    isArray: true,
    example: [PropertyType.APARTMENT, PropertyType.CONDOMINIUM],
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
    Array.isArray(value) ? [...new Set(value)] : value,
  )
  @IsEnum(PropertyType, { each: true })
  propertyTypes?: PropertyType[];

  @ApiPropertyOptional({
    example: 3,
    nullable: true,
    description: 'Minimum number of bedrooms',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  bedrooms?: number | null;

  @ApiPropertyOptional({ example: 80, nullable: true, description: 'm²' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99_999_999)
  sizeMin?: number | null;

  @ApiPropertyOptional({ example: 200, nullable: true, description: 'm²' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99_999_999)
  sizeMax?: number | null;
}
