import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class AddListingImageDto {
  @ApiProperty({
    description: 'File reference returned by the media upload',
    example: 'listings/abc/living-room.jpg',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  fileRef: string;

  @ApiPropertyOptional({
    description:
      'Zero-based gallery position. Later images move down one place. Omit to add at the end.',
    example: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  position?: number;
}

export class ReorderListingImagesDto {
  @ApiProperty({
    type: [String],
    description: 'Every image ID of the listing, in the new order',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  imageIds: string[];
}
