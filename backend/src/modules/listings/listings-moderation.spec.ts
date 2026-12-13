import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ListingsService } from './listings.service';

describe('ListingsService moderation', () => {
  let service: ListingsService;

  const listingRow = (overrides: Record<string, unknown> = {}) => ({
    id: 'listing-1',
    title: 'Bole apartment',
    description: 'Nice',
    propertyType: 'APARTMENT',
    city: 'Addis Ababa',
    subCity: 'Bole',
    areaOrAddress: 'Near Edna Mall',
    bedrooms: 2,
    bathrooms: 1,
    sizeM2: { toNumber: () => 100 },
    totalPrice: { toNumber: () => 5000000 },
    currency: 'ETB',
    paymentTerms: '50% upfront',
    finishingLevel: 'FULLY_FINISHED',
    state: 'APPROVED',
    rejectionReason: null,
    reviewedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    images: [],
    agent: { id: 'agent-1', userId: 'u', user: { fullName: 'A', phone: null } },
    company: {
      id: 'co-1',
      userId: 'cu',
      legalName: 'Acme',
      contactEmail: 'c@test.et',
      contactPhone: '0911',
    },
    ...overrides,
  });

  const mockPrisma = {
    listing: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn(),
  };

  const pending = (company = 'APPROVED', agent = 'APPROVED') => ({
    state: 'PENDING_REVIEW',
    company: { verificationState: company },
    agent: { verificationState: agent },
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ListingsService(mockPrisma as unknown as PrismaService);
    mockPrisma.$transaction.mockImplementation((arg: unknown) =>
      typeof arg === 'function'
        ? (arg as (tx: unknown) => unknown)(mockPrisma)
        : Promise.all(arg as Promise<unknown>[]),
    );
    mockPrisma.listing.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.listing.findUniqueOrThrow.mockResolvedValue(listingRow());
  });

  describe('review', () => {
    it('approves a listing under review and audits it', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(pending());

      const result = await service.review(
        'listing-1',
        { state: 'APPROVED', rejectionReason: 'ignored' },
        'admin-1',
      );

      expect(mockPrisma.listing.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'listing-1',
          state: 'PENDING_REVIEW',
          deletedAt: null,
        },
        data: {
          state: 'APPROVED',
          rejectionReason: null,
          reviewedBy: 'admin-1',
          reviewedAt: expect.any(Date),
        },
      });
      expect(mockPrisma.auditLog.create.mock.calls[0][0].data).toEqual({
        entityType: 'Listing',
        entityId: 'listing-1',
        action: 'LISTING_APPROVED',
        actorId: 'admin-1',
        previousStatus: 'PENDING_REVIEW',
        newStatus: 'APPROVED',
        reason: null,
      });
      expect(result.state).toBe('APPROVED');
    });

    it('rejects with a reason', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(pending());

      await service.review(
        'listing-1',
        { state: 'REJECTED', rejectionReason: '  Blurry photos ' },
        'admin-1',
      );

      expect(mockPrisma.listing.updateMany.mock.calls[0][0].data).toMatchObject(
        { state: 'REJECTED', rejectionReason: 'Blurry photos' },
      );
      expect(mockPrisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
        action: 'LISTING_REJECTED',
        reason: 'Blurry photos',
      });
    });

    it('needs a reason to reject', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(pending());
      await expect(
        service.review('listing-1', { state: 'REJECTED' }, 'a'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it.each(['DRAFT', 'APPROVED', 'REJECTED'])(
      'only moderates PENDING_REVIEW listings (not %s)',
      async (state) => {
        mockPrisma.listing.findFirst.mockResolvedValue({
          ...pending(),
          state,
        });
        await expect(
          service.review('listing-1', { state: 'APPROVED' }, 'a'),
        ).rejects.toBeInstanceOf(ConflictException);
        expect(mockPrisma.listing.updateMany).not.toHaveBeenCalled();
      },
    );

    it('will not approve while the company or agent is unverified', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(pending('REJECTED'));
      await expect(
        service.review('listing-1', { state: 'APPROVED' }, 'a'),
      ).rejects.toBeInstanceOf(ConflictException);

      // ...but it can still be rejected
      await expect(
        service.review(
          'listing-1',
          { state: 'REJECTED', rejectionReason: 'Company revoked' },
          'a',
        ),
      ).resolves.toBeDefined();
    });

    it('409s when another admin decided first, without auditing', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(pending());
      mockPrisma.listing.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.review('listing-1', { state: 'APPROVED' }, 'a'),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
    });

    it('404s for missing or archived listings', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(null);
      await expect(
        service.review('nope', { state: 'APPROVED' }, 'a'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(mockPrisma.listing.findFirst.mock.calls[0][0].where).toEqual({
        id: 'nope',
        deletedAt: null,
      });
    });
  });

  it('findForModeration defaults to PENDING_REVIEW, oldest first', async () => {
    mockPrisma.listing.findMany.mockResolvedValue([]);
    mockPrisma.listing.count.mockResolvedValue(0);

    await service.findForModeration({ search: 'acme' });

    const args = mockPrisma.listing.findMany.mock.calls[0][0];
    expect(args.where).toMatchObject({
      state: 'PENDING_REVIEW',
      deletedAt: null,
    });
    expect(args.where.OR).toHaveLength(2);
    expect(args.orderBy[0]).toEqual({ updatedAt: 'asc' });
  });
});
