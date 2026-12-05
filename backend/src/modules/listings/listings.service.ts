import { Injectable } from '@nestjs/common';
import { CreateListingDto, UpdateListingDto, ListingQueryDto } from './dto';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { Listing } from './entities/listing.entity';
import { ActiveUserData } from '../../common/interfaces';

@Injectable()
export class ListingsService {
  async create(createListingDto: CreateListingDto, user: ActiveUserData) {
    return {
      id: 'lst_' + Date.now(),
      ...createListingDto,
      agentId: user.id,
      companyId: user.companyId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async findAll(query: ListingQueryDto) {
    const { page = 1, limit = 10 } = query;
    const listings: Listing[] = [];
    return createPaginatedResponse(listings, 0, page, limit);
  }

  async findOne(id: string) {
    return {
      id,
      title: 'Modern Luxury Villa',
      description: 'Stunning property with panoramic views',
      price: 550000,
      currency: 'USD',
      propertyType: 'Villa',
      bedrooms: 4,
      bathrooms: 3,
      squareMeters: 300,
      address: '742 Evergreen Terrace',
      city: 'Springfield',
      country: 'USA',
      images: [],
      features: ['Pool', 'Garage'],
      status: 'ACTIVE',
      agentId: 'usr_mock_agent',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async update(
    id: string,
    updateListingDto: UpdateListingDto,
    user: ActiveUserData,
  ) {
    return {
      id,
      ...updateListingDto,
      updatedAt: new Date(),
    };
  }

  async remove(id: string, user: ActiveUserData) {
    return { id, deleted: true };
  }
}
