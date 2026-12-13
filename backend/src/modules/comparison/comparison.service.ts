import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ListingState } from '../../generated/prisma/client';
import {
  formatListingResponse,
  LISTING_INCLUDE,
  ListingResponse,
} from '../listings/listing-response.helper';
import { CompareListingsDto } from './dto';

@Injectable()
export class ComparisonService {
  constructor(private readonly prisma: PrismaService) {}

  async compare(dto: CompareListingsDto) {
    const { listingIds } = dto;

    if (new Set(listingIds).size !== listingIds.length) {
      throw new BadRequestException('Duplicate listing IDs are not allowed');
    }

    const found = await this.prisma.listing.findMany({
      where: {
        id: { in: listingIds },
        deletedAt: null,
        state: ListingState.APPROVED,
      },
      include: LISTING_INCLUDE,
    });

    if (found.length !== listingIds.length) {
      throw new NotFoundException(
        'One or more listings were not found or are not available for comparison',
      );
    }

    const byId = new Map(found.map((item) => [item.id, item]));
    const orderedListings: ListingResponse[] = listingIds.map((id) =>
      formatListingResponse(byId.get(id)!),
    );

    const lowestPrice = this.pickExtreme(
      orderedListings,
      (l) => l.totalPrice,
      'min',
    );
    const highestPrice = this.pickExtreme(
      orderedListings,
      (l) => l.totalPrice,
      'max',
    );
    const smallestSize = this.pickExtreme(
      orderedListings,
      (l) => l.sizeM2,
      'min',
    );
    const largestSize = this.pickExtreme(
      orderedListings,
      (l) => l.sizeM2,
      'max',
    );
    const bestValuePerM2 = this.pickExtreme(
      orderedListings,
      (l) => l.pricePerM2,
      'min',
    );
    const highestPerM2 = this.pickExtreme(
      orderedListings,
      (l) => l.pricePerM2,
      'max',
    );

    return {
      listingIds,
      listings: orderedListings,
      comparisonMatrix: {
        price: {
          values: orderedListings.map((l) => ({
            listingId: l.id,
            totalPrice: l.totalPrice,
            currency: l.currency,
          })),
          min: lowestPrice.totalPrice,
          max: highestPrice.totalPrice,
          lowestListingId: lowestPrice.id,
          highestListingId: highestPrice.id,
        },
        size: {
          values: orderedListings.map((l) => ({
            listingId: l.id,
            sizeM2: l.sizeM2,
          })),
          min: smallestSize.sizeM2,
          max: largestSize.sizeM2,
          smallestListingId: smallestSize.id,
          largestListingId: largestSize.id,
        },
        pricePerM2: {
          values: orderedListings.map((l) => ({
            listingId: l.id,
            pricePerM2: l.pricePerM2,
            currency: l.currency,
          })),
          min: bestValuePerM2.pricePerM2,
          max: highestPerM2.pricePerM2,
          bestValueListingId: bestValuePerM2.id,
        },
        specs: orderedListings.map((l) => ({
          listingId: l.id,
          title: l.title,
          propertyType: l.propertyType,
          bedrooms: l.bedrooms,
          bathrooms: l.bathrooms,
          finishingLevel: l.finishingLevel,
          city: l.city,
          subCity: l.subCity,
          areaOrAddress: l.areaOrAddress,
          paymentTerms: l.paymentTerms,
        })),
      },
    };
  }

  private pickExtreme(
    listings: ListingResponse[],
    selector: (item: ListingResponse) => number,
    mode: 'min' | 'max',
  ): ListingResponse {
    return listings.reduce((best, current) => {
      const currentVal = selector(current);
      const bestVal = selector(best);
      if (mode === 'min') {
        return currentVal < bestVal ? current : best;
      }
      return currentVal > bestVal ? current : best;
    });
  }
}
