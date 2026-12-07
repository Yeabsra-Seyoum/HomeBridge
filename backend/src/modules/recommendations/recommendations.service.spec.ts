import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Role } from '../../common/enums/role.enum';
import { PrismaService } from '../../database/prisma.service';
import {
  ListingState,
  Prisma,
  PropertyType,
} from '../../generated/prisma/client';
import { RateRecommendationDto, RecommendationQueryDto } from './dto';
import { RecommendationsService } from './recommendations.service';

describe('RecommendationsService', () => {
  let service: RecommendationsService;

  const mockPrisma = {
    listing: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    buyerPreference: {
      findUnique: jest.fn(),
    },
    activityEvent: {
      findMany: jest.fn(),
    },
    recommendationRating: {
      findMany: jest.fn(),
      upsert: jest.fn(),
    },
  };

  const makeCandidate = (
    id: string,
    overrides: Record<string, unknown> = {},
  ) => ({
    id,
    title: `Listing ${id}`,
    description: 'Description',
    propertyType: PropertyType.APARTMENT,
    city: 'Addis Ababa',
    subCity: 'Bole',
    areaOrAddress: 'Near Airport',
    bedrooms: 3,
    bathrooms: 2,
    sizeM2: new Prisma.Decimal('120.00'),
    totalPrice: new Prisma.Decimal('6000000.00'),
    currency: 'ETB',
    paymentTerms: '30% down',
    finishingLevel: 'FULLY_FINISHED',
    state: ListingState.APPROVED,
    rejectionReason: null,
    reviewedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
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
    _count: {
      savedBy: 0,
      activityEvents: 0,
    },
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RecommendationsService(
      mockPrisma as unknown as PrismaService,
    );
  });

  it('denies AGENT and COMPANY users from recommendations', async () => {
    await expect(
      service.getRecommendations(
        {},
        { id: 'u1', email: 'agent@test.et', role: Role.AGENT },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('returns trending recommendations for public visitors', async () => {
    mockPrisma.listing.findMany.mockResolvedValue([
      makeCandidate('lst-low', { _count: { savedBy: 0, activityEvents: 1 } }),
      makeCandidate('lst-hot', { _count: { savedBy: 4, activityEvents: 10 } }),
    ]);

    const result = await service.getRecommendations({ page: 1, limit: 10 });

    expect(result.items[0].id).toBe('lst-hot');
    expect(result.items[0].matchReasons).toContain('Trending property');
    expect(result.items[0].userRating).toBeNull();
    expect(mockPrisma.buyerPreference.findUnique).not.toHaveBeenCalled();
  });

  it('ranks buyer recommendations using preferences, activity history, and ratings', async () => {
    mockPrisma.listing.findMany.mockResolvedValue([
      makeCandidate('lst-mismatch', {
        propertyType: PropertyType.COMMERCIAL,
        subCity: 'Akaki',
        totalPrice: new Prisma.Decimal('25000000'),
        bedrooms: 1,
      }),
      makeCandidate('lst-disliked', {
        propertyType: PropertyType.APARTMENT,
        subCity: 'Bole',
        totalPrice: new Prisma.Decimal('6000000'),
        bedrooms: 3,
      }),
      makeCandidate('lst-best', {
        propertyType: PropertyType.APARTMENT,
        subCity: 'Bole',
        totalPrice: new Prisma.Decimal('5800000'),
        bedrooms: 3,
      }),
    ]);

    mockPrisma.buyerPreference.findUnique.mockResolvedValue({
      id: 'pref-1',
      buyerId: 'buyer-1',
      budgetMin: new Prisma.Decimal('3000000'),
      budgetMax: new Prisma.Decimal('8000000'),
      locations: ['Bole'],
      propertyTypes: [PropertyType.APARTMENT],
      bedrooms: 3,
      sizeMin: new Prisma.Decimal('100'),
      sizeMax: new Prisma.Decimal('150'),
    });

    mockPrisma.activityEvent.findMany.mockResolvedValue([
      {
        eventType: 'SAVE',
        listing: {
          propertyType: PropertyType.APARTMENT,
          city: 'Addis Ababa',
          subCity: 'Bole',
        },
      },
    ]);

    mockPrisma.recommendationRating.findMany.mockResolvedValue([
      {
        listingId: 'lst-disliked',
        relevant: false,
        listing: {
          propertyType: PropertyType.APARTMENT,
          subCity: 'Bole',
        },
      },
    ]);

    const result = await service.getRecommendations(
      { page: 1, limit: 10 },
      { id: 'buyer-1', email: 'buyer@test.et', role: Role.BUYER },
    );

    expect(result.items.map((i) => i.id)).toEqual([
      'lst-best',
      'lst-mismatch',
      'lst-disliked',
    ]);
    expect(result.items[0].matchReasons).toEqual(
      expect.arrayContaining([
        'Within budget',
        'Preferred location',
        'Preferred property type',
        'Matches bedroom count',
        'Within preferred size',
        'Matches your browsing history',
      ]),
    );
    expect(result.items[2].userRating).toBe(false);
  });

  it('upserts buyer recommendation relevance rating', async () => {
    const ratedAt = new Date('2026-12-07T12:00:00Z');
    mockPrisma.listing.findFirst.mockResolvedValue({ id: 'lst-1' });
    mockPrisma.recommendationRating.upsert.mockResolvedValue({
      listingId: 'lst-1',
      relevant: true,
      ratedAt,
    });

    const result = await service.rateRecommendation('lst-1', 'buyer-1', {
      relevant: true,
    });

    expect(mockPrisma.recommendationRating.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          buyerId_listingId: { buyerId: 'buyer-1', listingId: 'lst-1' },
        },
      }),
    );
    expect(result).toEqual({
      listingId: 'lst-1',
      relevant: true,
      ratedAt,
    });
  });

  it('throws NotFoundException when rating a missing or unapproved listing', async () => {
    mockPrisma.listing.findFirst.mockResolvedValue(null);

    await expect(
      service.rateRecommendation('lst-404', 'buyer-1', { relevant: false }),
    ).rejects.toThrow(NotFoundException);
  });

  it('validates recommendation DTOs', async () => {
    const queryDto = plainToInstance(RecommendationQueryDto, {
      preferredCity: '  Bole  ',
      propertyType: PropertyType.VILLA,
      maxBudget: '10000000',
    });
    expect(await validate(queryDto)).toHaveLength(0);
    expect(queryDto.preferredCity).toBe('Bole');
    expect(queryDto.maxBudget).toBe(10000000);

    const badRating = plainToInstance(RateRecommendationDto, {
      relevant: 'yes',
    });
    expect((await validate(badRating)).length).toBeGreaterThan(0);
  });
});
