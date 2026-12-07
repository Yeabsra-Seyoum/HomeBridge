import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class RateRecommendationDto {
  @ApiProperty({
    description: 'Whether the recommended listing is relevant to the buyer',
    example: true,
  })
  @IsBoolean()
  @IsNotEmpty()
  relevant: boolean;
}
