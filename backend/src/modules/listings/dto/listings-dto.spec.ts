import {
  ArgumentMetadata,
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';
import { CreateListingDto } from './create-listing.dto';
import { ReorderListingImagesDto } from './listing-image.dto';
import { ListingQueryDto } from './listing-query.dto';
import { UpdateListingDto } from './update-listing.dto';

// Same options as the global pipe in main.ts
const pipe = new ValidationPipe({
  whitelist: true,
  transform: true,
  forbidNonWhitelisted: true,
  transformOptions: { enableImplicitConversion: true },
});

const validate = <T>(
  metatype: new () => T,
  value: unknown,
  type: ArgumentMetadata['type'] = 'body',
) => pipe.transform(value, { type, metatype }) as Promise<T>;

const validListing = {
  title: 'Modern apartment in Bole',
  description: 'Bright corner unit with a city view and parking.',
  propertyType: 'APARTMENT',
  city: 'Addis Ababa',
  subCity: 'Bole',
  areaOrAddress: 'Near Edna Mall',
  bedrooms: 3,
  bathrooms: 2,
  sizeM2: 120.5,
  totalPrice: 6500000,
  paymentTerms: '30% down, rest over 24 months',
  finishingLevel: 'FULLY_FINISHED',
};

describe('Listings DTO validation', () => {
  describe('CreateListingDto', () => {
    it('accepts a valid listing and normalises currency', async () => {
      const dto = await validate(CreateListingDto, {
        ...validListing,
        currency: 'etb',
      });
      expect(dto.currency).toBe('ETB');
    });

    it.each([
      [{ title: 'Hi' }],
      [{ propertyType: 'CASTLE' }],
      [{ totalPrice: 0 }],
      [{ bedrooms: 1.5 }],
      [{ currency: 'BIRR' }],
      [{ finishingLevel: 'SHINY' }],
      [{ images: Array.from({ length: 21 }, (_, i) => `${i}.jpg`) }],
      [{ state: 'APPROVED' }],
      [{ companyId: '4b0f1c1e-1b8a-4a52-9d4f-6f3a3f1c2d11' }],
    ])('rejects %j', async (override) => {
      await expect(
        validate(CreateListingDto, { ...validListing, ...override }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('UpdateListingDto', () => {
    it('accepts a partial update', async () => {
      const dto = await validate(UpdateListingDto, { totalPrice: '5000000' });
      expect(dto.totalPrice).toBe(5000000);
    });

    it('does not allow images or state through PATCH', async () => {
      await expect(
        validate(UpdateListingDto, { images: ['a.jpg'] }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        validate(UpdateListingDto, { state: 'APPROVED' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('ListingQueryDto', () => {
    it('parses numeric query strings', async () => {
      const dto = await validate(
        ListingQueryDto,
        { minPrice: '1000000', bedrooms: '2', propertyType: 'VILLA' },
        'query',
      );
      expect(dto).toMatchObject({
        minPrice: 1000000,
        bedrooms: 2,
        propertyType: 'VILLA',
        sortBy: 'createdAt',
      });
    });

    it('rejects sorting by an unknown field', async () => {
      await expect(
        validate(ListingQueryDto, { sortBy: 'agentId' }, 'query'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('ReorderListingImagesDto', () => {
    it('rejects duplicate ids', async () => {
      const id = '4b0f1c1e-1b8a-4a52-9d4f-6f3a3f1c2d11';
      await expect(
        validate(ReorderListingImagesDto, { imageIds: [id, id] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
