import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { MediaCategory } from '../../../generated/prisma/enums';

export class UploadMediaDto {
  @ApiProperty({ enum: MediaCategory, example: MediaCategory.LISTING_IMAGE })
  @IsEnum(MediaCategory)
  category: MediaCategory;
}
