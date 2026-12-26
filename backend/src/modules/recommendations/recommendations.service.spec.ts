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
    savedListing: {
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
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RecommendationsService(
      mockPrisma as unknown as PrismaService,
    );
    mockPrisma.buyerPreference.findUnique.mockResolvedValue(null);
    mockPrisma.activityEvent.findMany.mockResolvedValue([]);
    mockPrisma.savedListing.findMany.mockResolvedValue([]);
    mockPrisma.recommendationRating.findMany.mockResolvedValue([]);
  });

  const buyer = { id: 'buyer-1', email: 'buyer@test.et', role: Role.BUYER };
  const signal = (propertyType: PropertyType, subCity: string) => ({
    listing: { propertyType, subCity },
  });

  it('denies AGENT and COMPANY users from recommendations', async () => {
    await expect(
      service.getRecommendations(
        {},
        { id: 'u1', email: 'agent@test.et', role: Role.AGENT },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('shows visitors published listings, most recently published first', async () => {
    mockPrisma.listing.findMany.mockResolvedValue([
      makeCandidate('old', { reviewedAt: new Date('2026-12-01') }),
      makeCandidate('new', { reviewedAt: new Date('2026-12-05') }),
    ]);

    const result = await service.getRecommendations({ page: 1, limit: 10 });

    expect(result.items.map((i) => i.id)).toEqual(['new', 'old']);
    expect(mockPrisma.listing.findMany.mock.calls[0][0].where).toEqual({
      state: 'APPROVED',
      deletedAt: null,
      company: { verificationState: 'APPROVED' },
    });
    expect(mockPrisma.buyerPreference.findUnique).not.toHaveBeenCalled();
  });

  it('scores preferences with the points of SDD 7.6', async () => {
    mockPrisma.buyerPreference.findUnique.mockResolvedValue({
      budgetMin: new Prisma.Decimal('3000000'),
      budgetMax: new Prisma.Decimal('8000000'),
      locations: ['Bole'],
      propertyTypes: [PropertyType.APARTMENT],
      bedrooms: 3,
      sizeMin: new Prisma.Decimal('100'),
      sizeMax: new Prisma.Decimal('150'),
    });
    const other = { propertyType: PropertyType.VILLA, subCity: 'Akaki' };
    mockPrisma.listing.findMany.mockResolvedValue([
      makeCandidate('all'),
      makeCandidate('near-budget', {
        ...other,
        totalPrice: new Prisma.Decimal('9000000'),
        bedrooms: 1,
        sizeM2: new Prisma.Decimal('300'),
      }),
      makeCandidate('more-bedrooms', {
        ...other,
        totalPrice: new Prisma.Decimal('90000000'),
        bedrooms: 5,
        sizeM2: new Prisma.Decimal('300'),
      }),
    ]);

    const { items } = await service.getRecommendations({}, buyer);

    expect(items.map((i) => [i.id, i.score])).toEqual([
      ['all', 100],
      ['near-budget', 12],
      ['more-bedrooms', 10],
    ]);
    expect(items[0].matchReasons).toEqual([
      'Within budget',
      'Preferred location',
      'Preferred property type',
      'Matches bedroom count',
      'Within preferred size',
    ]);
  });

  it('gives 1 point per view and 3 per current save, once per listing, up to 15', async () => {
    mockPrisma.listing.findMany.mockResolvedValue([
      makeCandidate('bole-apartment'),
      makeCandidate('bole-villa', { propertyType: PropertyType.VILLA }),
      makeCandidate('unrelated', {
        propertyType: PropertyType.VILLA,
        subCity: 'Akaki',
      }),
    ]);
    mockPrisma.activityEvent.findMany.mockResolvedValue([
      // Same type and same sub-city still counts once
      signal(PropertyType.APARTMENT, 'Bole'),
    ]);
    mockPrisma.savedListing.findMany.mockResolvedValue([
      signal(PropertyType.APARTMENT, 'Yeka'),
    ]);

    const scores = async () =>
      Object.fromEntries(
        (await service.getRecommendations({}, buyer)).items.map((i) => [
          i.id,
          i.score,
        ]),
      );

    expect(await scores()).toEqual({
      'bole-apartment': 4,
      'bole-villa': 1,
      unrelated: 0,
    });
    expect(mockPrisma.activityEvent.findMany.mock.calls[0][0].where).toEqual({
      buyerId: 'buyer-1',
      eventType: 'VIEW',
    });

    mockPrisma.savedListing.findMany.mockResolvedValue(
      Array(9).fill(signal(PropertyType.APARTMENT, 'Yeka')),
    );
    expect((await scores())['bole-apartment']).toBe(15);
  });

  it('returns relevance ratings without changing the score', async () => {
    mockPrisma.listing.findMany.mockResolvedValue([
      makeCandidate('disliked', { reviewedAt: new Date('2026-12-05') }),
      makeCandidate('liked', { reviewedAt: new Date('2026-12-01') }),
    ]);
    mockPrisma.recommendationRating.findMany.mockResolvedValue([
      { listingId: 'disliked', relevant: false },
      { listingId: 'liked', relevant: true },
    ]);

    const { items } = await service.getRecommendations({}, buyer);

    expect(items.map((i) => [i.id, i.score, i.userRating])).toEqual([
      ['disliked', 0, false],
      ['liked', 0, true],
    ]);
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
