import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsString } from 'class-validator';

export class CompareListingsDto {
  @ApiProperty({
    description: 'Array of listing IDs to compare (between 2 and 4)',
    example: ['lst_1', 'lst_2'],
  })
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(2)
  @ArrayMaxSize(4)
  listingIds: string[];
}
