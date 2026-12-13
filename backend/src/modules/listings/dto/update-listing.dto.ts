import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateListingDto } from './create-listing.dto';

// Images are managed through the /listings/:id/images endpoints
export class UpdateListingDto extends PartialType(
  OmitType(CreateListingDto, ['images'] as const),
) {}
