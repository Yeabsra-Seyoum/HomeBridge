import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class RecommendationQueryDto {
  @ApiPropertyOptional({ description: 'Preferred location or city' })
  @IsOptional()
  @IsString()
  preferredCity?: string;

  @ApiPropertyOptional({ description: 'Preferred property type' })
  @IsOptional()
  @IsString()
  propertyType?: string;

  @ApiPropertyOptional({ description: 'Maximum budget' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxBudget?: number;
}
