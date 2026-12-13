import { ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { MediaCategory } from '../../../generated/prisma/enums';

/** Admin listing of every uploaded asset. */
export class MediaQueryDto extends PickType(PaginationQueryDto, [
  'page',
  'limit',
] as const) {
  @ApiPropertyOptional({ enum: MediaCategory })
  @IsOptional()
  @IsEnum(MediaCategory)
  category?: MediaCategory;

  @ApiPropertyOptional({ description: 'Only files uploaded by this user' })
  @IsOptional()
  @IsUUID()
  ownerId?: string;
}
