import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import {
  ListingState,
  VerificationState,
} from '../../../generated/prisma/enums';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const DECISIONS = ['APPROVED', 'REJECTED'] as const;
export type Decision = (typeof DECISIONS)[number];

// ---------------------------------------------------------------------------
// Companies
// ---------------------------------------------------------------------------

export class AdminCompaniesQueryDto extends PickType(PaginationQueryDto, [
  'page',
  'limit',
] as const) {
  @ApiPropertyOptional({
    enum: VerificationState,
    default: VerificationState.PENDING,
  })
  @IsOptional()
  @IsEnum(VerificationState)
  verificationState?: VerificationState = VerificationState.PENDING;

  @ApiPropertyOptional({
    description: 'Legal name, registration number or email',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class VerifyCompanyDto {
  @ApiProperty({ enum: DECISIONS })
  @IsIn(DECISIONS)
  state: Decision;

  @ApiPropertyOptional({
    description: 'Required when rejecting; shown to the company',
    example: 'Trade license has expired',
  })
  @ValidateIf(
    (dto: VerifyCompanyDto) =>
      dto.state === 'REJECTED' || dto.reason !== undefined,
  )
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'reason is required when rejecting' })
  @MaxLength(1000)
  reason?: string;
}

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

export class AdminListingsQueryDto extends PickType(PaginationQueryDto, [
  'page',
  'limit',
] as const) {
  @ApiPropertyOptional({
    enum: ListingState,
    default: ListingState.PENDING_REVIEW,
  })
  @IsOptional()
  @IsEnum(ListingState)
  state?: ListingState = ListingState.PENDING_REVIEW;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  companyId?: string;

  @ApiPropertyOptional({ description: 'Listing title or company name' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class ReviewListingDto {
  @ApiProperty({ enum: DECISIONS })
  @IsIn(DECISIONS)
  state: Decision;

  @ApiPropertyOptional({
    description: 'Required when rejecting; shown to the agent',
    example: 'Photos do not match the description',
  })
  @ValidateIf(
    (dto: ReviewListingDto) =>
      dto.state === 'REJECTED' || dto.rejectionReason !== undefined,
  )
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'rejectionReason is required when rejecting' })
  @MaxLength(1000)
  rejectionReason?: string;
}
