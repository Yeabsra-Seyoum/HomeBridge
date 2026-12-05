import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class BaseRegisterDto {
  @ApiProperty({ example: 'Abebe Bikila' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  fullName: string;

  @ApiProperty({ example: 'user@homebridge.et' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'SecurePassword123!' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(128)
  password: string;
}

export class RegisterBuyerDto extends BaseRegisterDto {
  @ApiPropertyOptional({ example: '+251911223344' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;
}

export class RegisterAgentDto extends BaseRegisterDto {
  @ApiProperty({ example: '+251911223344' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone: string;

  @ApiProperty({
    description: 'Existing agency company ID the agent is affiliating with',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  @IsNotEmpty()
  companyId: string;
}

export class RegisterCompanyDto extends BaseRegisterDto {
  @ApiProperty({ example: '+251911223344' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone: string;

  @ApiProperty({ example: 'Addis Prime Real Estate PLC' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  legalName: string;

  @ApiProperty({ example: 'TIN-0098765432' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  registrationNumber: string;

  @ApiProperty({ example: 'Bole Sub-City, Woreda 03, Addis Ababa' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  address: string;

  @ApiProperty({ example: 'uploads/proof-docs/company-license.pdf' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  proofDocumentRef: string;

  @ApiPropertyOptional({ example: 'contact@addisprime.et' })
  @IsOptional()
  @IsEmail()
  contactEmail?: string;

  @ApiPropertyOptional({ example: '+251116123456' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  contactPhone?: string;
}
