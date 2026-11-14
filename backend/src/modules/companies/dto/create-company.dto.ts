import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCompanyDto {
  @ApiProperty({ example: 'Apex Real Estate Partners' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Apex Real Estate Partners LLC' })
  @IsString()
  @IsNotEmpty()
  legalName: string;

  @ApiProperty({ example: 'REG-98765432' })
  @IsString()
  @IsNotEmpty()
  registrationNumber: string;

  @ApiProperty({ example: 'contact@apexpartners.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '+15551234567' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ example: 'https://apexpartners.com' })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiProperty({ example: '100 Financial Way, Suite 400' })
  @IsString()
  @IsNotEmpty()
  address: string;
}
