import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import {
  FinishingLevel,
  ListingState,
  PropertyType,
} from '../../../generated/prisma/enums';

export const LISTING_SORT_FIELDS = [
  'createdAt',
  'totalPrice',
  'sizeM2',
  'bedrooms',
] as const;
export type ListingSortField = (typeof LISTING_SORT_FIELDS)[number];

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** The public search can also sort by the derived price per m². */
export const LISTING_SEARCH_SORT_FIELDS = [
  ...LISTING_SORT_FIELDS,
  'pricePerM2',
] as const;
export type ListingSearchSortField =
  (typeof LISTING_SEARCH_SORT_FIELDS)[number];

/** Query for the public search (GET /listings). */
export class ListingQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'Addis Ababa' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: 'Bole' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  subCity?: string;

  @ApiPropertyOptional({ enum: PropertyType })
  @IsOptional()
  @IsEnum(PropertyType)
  propertyType?: PropertyType;

  @ApiPropertyOptional({ description: 'Minimum total price' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ description: 'Maximum total price' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ description: 'Minimum number of bedrooms' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  bedrooms?: number;

  @ApiPropertyOptional({ enum: FinishingLevel })
  @IsOptional()
  @IsEnum(FinishingLevel)
  finishingLevel?: FinishingLevel;

  @ApiPropertyOptional({ description: 'Minimum size in m²' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minSize?: number;

  @ApiPropertyOptional({ description: 'Maximum size in m²' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxSize?: number;

  @ApiPropertyOptional({
    description: 'Matches title, description, address, city or sub-city',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    enum: LISTING_SEARCH_SORT_FIELDS,
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(LISTING_SEARCH_SORT_FIELDS)
  sortBy?: ListingSearchSortField = 'createdAt';
}

/** Query for an author's own listings (GET /listings/my/listings). */
export class MyListingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ListingState })
  @IsOptional()
  @IsEnum(ListingState)
  state?: ListingState;

  @ApiPropertyOptional({ enum: LISTING_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(LISTING_SORT_FIELDS)
  sortBy?: ListingSortField = 'createdAt';
}

export const SAVED_LISTING_SORT_FIELDS = ['savedAt'] as const;
export type SavedListingSortField = (typeof SAVED_LISTING_SORT_FIELDS)[number];

/** Query for buyer's saved properties (GET /listings/saved/all). */
export class SavedListingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: SAVED_LISTING_SORT_FIELDS, default: 'savedAt' })
  @IsOptional()
  @IsIn(SAVED_LISTING_SORT_FIELDS)
  sortBy?: SavedListingSortField = 'savedAt';
}
