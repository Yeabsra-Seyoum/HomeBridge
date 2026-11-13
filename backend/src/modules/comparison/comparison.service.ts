import { Injectable } from '@nestjs/common';
import { CompareListingsDto } from './dto';

@Injectable()
export class ComparisonService {
  async compare(compareListingsDto: CompareListingsDto) {
    return {
      listingIds: compareListingsDto.listingIds,
      comparisonMatrix: {
        priceComparison: [],
        sizeComparison: [],
        amenitiesMatrix: {},
        costPerSquareMeter: {},
      },
    };
  }
}
