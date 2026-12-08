import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SignContractDto {
  @ApiProperty({
    description: 'Reference or vector data for the signer signature image',
    example: 'uploads/signatures/buyer-sig-123.png',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  signatureImageRef: string;
}
