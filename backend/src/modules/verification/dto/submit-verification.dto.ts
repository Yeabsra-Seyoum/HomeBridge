import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { VerificationType } from '../entities/verification.entity';

export class SubmitVerificationDto {
  @ApiProperty({
    enum: VerificationType,
    example: VerificationType.REAL_ESTATE_LICENSE,
  })
  @IsEnum(VerificationType)
  type: VerificationType;

  @ApiProperty({
    type: [String],
    example: ['https://cdn.homebridge.com/docs/license.pdf'],
  })
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  documentUrls: string[];

  @ApiPropertyOptional({ example: 'cmp_12345' })
  @IsOptional()
  @IsString()
  companyId?: string;
}
