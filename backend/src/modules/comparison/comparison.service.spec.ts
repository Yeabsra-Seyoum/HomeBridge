import { BadRequestException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../../database/prisma.service';
import { ListingState, Prisma } from '../../generated/prisma/client';
import { ComparisonService } from './comparison.service';
import { CompareListingsDto } from './dto';

describe('ComparisonService', () => {
  let service: ComparisonService;

  const mockPrisma = {
    listing: {
      findMany: jest.fn(),
    },
  };

  const makeListing = (
    id: string,
    totalPrice: string,
    sizeM2: string,
    bedrooms = 3,
  ) => ({
    id,
    title: `Listing ${id}`,
    description: 'Description',
    propertyType: 'APARTMENT',
    city: 'Addis Ababa',
    subCity: 'Bole',
    areaOrAddress: 'Bole Medhanialem',
    bedrooms,
    bathrooms: 2,
    sizeM2: new Prisma.Decimal(sizeM2),
    totalPrice: new Prisma.Decimal(totalPrice),
    currency: 'ETB',
    paymentTerms: '30% down',
    finishingLevel: 'FULLY_FINISHED',
    state: ListingState.APPROVED,
    rejectionReason: null,
    reviewedAt: null,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    images: [],
    agent: {
      id: 'agt-1',
      userId: 'usr-1',
      verificationState: 'APPROVED',
      user: { fullName: 'Agent One', phone: '+251911000000' },
    },
    company: {
      id: 'cmp-1',
      userId: 'usr-2',
      legalName: 'Addis Prime PLC',
      contactEmail: 'info@addisprime.et',
      contactPhone: '+251911000000',
      verificationState: 'APPROVED',
    },
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ComparisonService(mockPrisma as unknown as PrismaService);
  });

  it('rejects duplicate listingIds', async () => {
    await expect(
      service.compare({
        listingIds: [
          '550e8400-e29b-41d4-a716-446655440000',
          '550e8400-e29b-41d4-a716-446655440000',
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when any listing is missing or unapproved', async () => {
    const id1 = '550e8400-e29b-41d4-a716-446655440000';
    const id2 = '550e8400-e29b-41d4-a716-446655440001';
    mockPrisma.listing.findMany.mockResolvedValue([
      makeListing(id1, '5000000', '100'),
    ]);

    await expect(service.compare({ listingIds: [id1, id2] })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('builds structured side-by-side matrix preserving requested order', async () => {
    const id1 = '550e8400-e29b-41d4-a716-446655440000';
    const id2 = '550e8400-e29b-41d4-a716-446655440001';
    const id3 = '550e8400-e29b-41d4-a716-446655440002';

    // Return in reverse DB order to verify input order preservation
    mockPrisma.listing.findMany.mockResolvedValue([
      makeListing(id3, '9000000', '150', 4),
      makeListing(id2, '4500000', '100', 2),
      makeListing(id1, '8000000', '200', 3),
    ]);

    const result = await service.compare({ listingIds: [id1, id2, id3] });

    expect(result.listings.map((l) => l.id)).toEqual([id1, id2, id3]);
    expect(result.comparisonMatrix.price).toMatchObject({
      min: 4500000,
      max: 9000000,
      lowestListingId: id2,
      highestListingId: id3,
    });
    expect(result.comparisonMatrix.size).toMatchObject({
      min: 100,
      max: 200,
      smallestListingId: id2,
      largestListingId: id1,
    });
    expect(result.comparisonMatrix.pricePerM2).toMatchObject({
      min: 40000,
      max: 60000,
      bestValueListingId: id1,
    });
    expect(result.comparisonMatrix.specs).toHaveLength(3);
  });

  it('validates CompareListingsDto array bounds and UUIDs', async () => {
    const tooFew = plainToInstance(CompareListingsDto, {
      listingIds: ['550e8400-e29b-41d4-a716-446655440000'],
    });
    expect((await validate(tooFew)).length).toBeGreaterThan(0);

    const valid = plainToInstance(CompareListingsDto, {
      listingIds: [
        '550e8400-e29b-41d4-a716-446655440000',
        '550e8400-e29b-41d4-a716-446655440001',
      ],
    });
    expect(await validate(valid)).toHaveLength(0);
  });
});
