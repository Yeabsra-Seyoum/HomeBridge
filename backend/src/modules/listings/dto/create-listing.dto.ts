import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ListingStatus } from '../../../common/enums';

export class CreateListingDto {
  @ApiProperty({ example: 'Modern 3-Bedroom Villa with Pool' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 'Beautiful modern villa located in a quiet neighborhood...',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 450000 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiPropertyOptional({ default: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @ApiProperty({ example: 'Villa' })
  @IsString()
  @IsNotEmpty()
  propertyType: string;

  @ApiProperty({ example: 3 })
  @IsNumber()
  @Min(0)
  bedrooms: number;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @Min(0)
  bathrooms: number;

  @ApiProperty({ example: 220 })
  @IsNumber()
  @Min(1)
  squareMeters: number;

  @ApiProperty({ example: '123 Palm Grove Ave' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ example: 'Miami' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'USA' })
  @IsString()
  @IsNotEmpty()
  country: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['https://cdn.homebridge.com/img1.jpg'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional({
    type: [String],
    example: ['Swimming Pool', 'Garden', 'Garage'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @ApiPropertyOptional({ enum: ListingStatus, default: ListingStatus.ACTIVE })
  @IsOptional()
  @IsEnum(ListingStatus)
  status?: ListingStatus = ListingStatus.ACTIVE;
}
