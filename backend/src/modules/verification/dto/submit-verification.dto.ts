import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class SubmitVerificationDto {
  @ApiProperty({
    description:
      'fileRef of a PROOF_DOC you uploaded with POST /media/upload (the asset id)',
    example: '6f1c2a54-8d3e-4b7a-9c11-2f0e5d7a9b31',
  })
  @IsUUID()
  proofDocumentRef: string;

  @ApiProperty({ example: 'TIN-0098765432' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  registrationNumber: string;
}
