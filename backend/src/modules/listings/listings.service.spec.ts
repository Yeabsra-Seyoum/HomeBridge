import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { CreateListingDto } from './dto';
import { ListingsService } from './listings.service';

describe('ListingsService', () => {
  let service: ListingsService;

  const mockPrisma = {
    listing: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    listingImage: {
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
    },
    agent: { findUnique: jest.fn() },
    company: { findUnique: jest.fn() },
    auditLog: { create: jest.fn() },
    savedListing: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
    activityEvent: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const agentUser: ActiveUserData = {
    id: 'agent-user',
    email: 'agent@test.et',
    role: Role.AGENT,
  };
  const companyUser: ActiveUserData = {
    id: 'company-user',
    email: 'company@test.et',
    role: Role.COMPANY,
  };

  const makeListing = (overrides: Record<string, unknown> = {}) => ({
    id: 'listing-1',
    companyId: 'company-1',
    agentId: 'agent-1',
    title: 'Modern apartment',
    description: 'A bright modern apartment in Bole',
    propertyType: 'APARTMENT',
    city: 'Addis Ababa',
    subCity: 'Bole',
    areaOrAddress: 'Near Edna Mall',
    bedrooms: 3,
    bathrooms: 2,
    sizeM2: new Prisma.Decimal('120.00'),
    totalPrice: new Prisma.Decimal('6000000.00'),
    currency: 'ETB',
    paymentTerms: '30% down',
    finishingLevel: 'FULLY_FINISHED',
    state: 'DRAFT',
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    images: [
      { id: 'img-a', fileRef: 'a.jpg', position: 0 },
      { id: 'img-b', fileRef: 'b.jpg', position: 1 },
    ],
    agent: {
      id: 'agent-1',
      userId: 'agent-user',
      verificationState: 'APPROVED',
      user: { fullName: 'Agent One', phone: '+251900000000' },
    },
    company: {
      id: 'company-1',
      userId: 'company-user',
      legalName: 'Bole Homes PLC',
      contactEmail: 'info@bolehomes.et',
      contactPhone: '+251911000000',
      verificationState: 'APPROVED',
    },
    ...overrides,
  });

  const createDto: CreateListingDto = {
    title: 'Modern apartment',
    description: 'A bright modern apartment in Bole',
    propertyType: 'APARTMENT',
    city: 'Addis Ababa',
    subCity: 'Bole',
    areaOrAddress: 'Near Edna Mall',
    bedrooms: 3,
    bathrooms: 2,
    sizeM2: 120,
    totalPrice: 6000000,
    paymentTerms: '30% down',
    finishingLevel: 'FULLY_FINISHED',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ListingsService(mockPrisma as unknown as PrismaService);
    mockPrisma.$transaction.mockImplementation((arg: unknown) =>
      typeof arg === 'function'
        ? (arg as (tx: typeof mockPrisma) => Promise<unknown>)(mockPrisma)
        : Promise.all(arg as Promise<unknown>[]),
    );
    mockPrisma.agent.findUnique.mockResolvedValue({
      id: 'agent-1',
      companyId: 'company-1',
      verificationState: 'APPROVED',
      company: { verificationState: 'APPROVED' },
    });
    mockPrisma.company.findUnique.mockResolvedValue({ id: 'company-1' });
    mockPrisma.listing.updateMany.mockResolvedValue({ count: 1 });
  });

  describe('findAll', () => {
    it('only returns approved, non-archived listings and applies filters', async () => {
      mockPrisma.listing.findMany.mockResolvedValue([
        makeListing({ state: 'APPROVED' }),
      ]);
      mockPrisma.listing.count.mockResolvedValue(1);

      const result = await service.findAll({
        page: 1,
        limit: 10,
        city: 'addis ababa',
        minPrice: 1000000,
        bedrooms: 2,
        search: 'bole',
        sortBy: 'totalPrice',
        sortOrder: 'ASC' as never,
      });

      const args = mockPrisma.listing.findMany.mock.calls[0][0];
      expect(args.where).toMatchObject({
        state: 'APPROVED',
        deletedAt: null,
        company: { verificationState: 'APPROVED' },
        city: { equals: 'addis ababa', mode: 'insensitive' },
        bedrooms: { gte: 2 },
        totalPrice: { gte: 1000000, lte: undefined },
      });
      expect(args.where.OR).toHaveLength(5);
      expect(args.orderBy).toEqual([{ totalPrice: 'asc' }, { id: 'asc' }]);

      expect(result.total).toBe(1);
      expect(result.items[0]).toMatchObject({
        totalPrice: 6000000,
        sizeM2: 120,
        pricePerM2: 50000,
        agent: { fullName: 'Agent One' },
        company: { legalName: 'Bole Homes PLC' },
      });
      expect(result.items[0].agent).not.toHaveProperty('userId');
    });

    it('sorts by the derived price per m² and pages after sorting', async () => {
      const { Decimal } = Prisma;
      const row = (id: string, totalPrice: number, sizeM2: number) => ({
        id,
        totalPrice: new Decimal(totalPrice),
        sizeM2: new Decimal(sizeM2),
      });
      // Per m²: a = 100, b = 50, c = 75. Total price alone would give a, c, b.
      const rows = [
        row('a', 1000, 10),
        row('b', 5000, 100),
        row('c', 1500, 20),
      ];
      mockPrisma.listing.findMany
        .mockResolvedValueOnce(rows)
        .mockResolvedValueOnce([makeListing(rows[2]), makeListing(rows[1])]);

      const result = await service.findAll({
        page: 1,
        limit: 2,
        sortBy: 'pricePerM2',
        sortOrder: 'ASC' as never,
      });

      expect(result.items.map((item) => item.id)).toEqual(['b', 'c']);
      expect(result.total).toBe(3);
    });

    it('rejects minPrice greater than maxPrice', async () => {
      await expect(
        service.findAll({ minPrice: 10, maxPrice: 5 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('shows an approved listing to anyone', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(
        makeListing({ state: 'APPROVED' }),
      );
      await expect(service.findOne('listing-1')).resolves.toMatchObject({
        id: 'listing-1',
      });
    });

    it('hides an approved listing of an unapproved company (IR-002)', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(
        makeListing({
          state: 'APPROVED',
          company: { ...makeListing().company, verificationState: 'REJECTED' },
        }),
      );
      await expect(service.findOne('listing-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('hides a draft from the public and from other users', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(makeListing());
      await expect(service.findOne('listing-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(
        service.findOne('listing-1', {
          id: 'someone',
          email: 'x@test.et',
          role: Role.BUYER,
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('shows a draft to its agent, its company and admins', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(makeListing());
      const admin = { id: 'admin', email: 'a@test.et', role: Role.ADMIN };
      for (const viewer of [agentUser, companyUser, admin]) {
        await expect(
          service.findOne('listing-1', viewer),
        ).resolves.toBeDefined();
      }
    });
  });

  describe('create', () => {
    it('creates a DRAFT for an agent, assigned to themselves, with ordered images', async () => {
      mockPrisma.listing.create.mockResolvedValue(makeListing());

      await service.create(
        { ...createDto, images: ['a.jpg', 'b.jpg'] },
        agentUser,
      );

      const { data } = mockPrisma.listing.create.mock.calls[0][0];
      expect(data).toMatchObject({
        companyId: 'company-1',
        agentId: 'agent-1',
        state: 'DRAFT',
        currency: 'ETB',
        images: {
          create: [
            { fileRef: 'a.jpg', position: 0 },
            { fileRef: 'b.jpg', position: 1 },
          ],
        },
      });
    });

    it.each([
      ['PENDING', 'APPROVED'],
      ['REJECTED', 'APPROVED'],
      ['APPROVED', 'PENDING'],
      ['APPROVED', 'REJECTED'],
    ])(
      'refuses a %s agent of a %s company (FR-004)',
      async (agentState, companyState) => {
        mockPrisma.agent.findUnique.mockResolvedValue({
          id: 'agent-1',
          companyId: 'company-1',
          verificationState: agentState,
          company: { verificationState: companyState },
        });

        for (const attempt of [
          () => service.create(createDto, agentUser),
          () => service.update('listing-1', { title: 'New' }, agentUser),
          () => service.submit('listing-1', agentUser),
          () => service.addImage('listing-1', { fileRef: 'x' }, agentUser),
        ]) {
          await expect(attempt()).rejects.toBeInstanceOf(ForbiddenException);
        }
        expect(mockPrisma.listing.create).not.toHaveBeenCalled();
      },
    );

    it('rejects users without an agent profile', async () => {
      mockPrisma.agent.findUnique.mockResolvedValue(null);
      await expect(service.create(createDto, agentUser)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });

  describe('findMine', () => {
    it('scopes agents to their own listings and companies to all of theirs', async () => {
      mockPrisma.listing.findMany.mockResolvedValue([]);
      mockPrisma.listing.count.mockResolvedValue(0);

      await service.findMine({ state: 'DRAFT' }, agentUser);
      await service.findMine({}, companyUser);

      expect(mockPrisma.listing.findMany.mock.calls[0][0].where).toEqual({
        deletedAt: null,
        agentId: 'agent-1',
        state: 'DRAFT',
      });
      expect(mockPrisma.listing.findMany.mock.calls[1][0].where).toEqual({
        deletedAt: null,
        companyId: 'company-1',
      });
    });
  });

  describe('ownership', () => {
    it("blocks an agent from another agent's listing", async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(
        makeListing({ agentId: 'agent-9' }),
      );
      await expect(
        service.update('listing-1', { title: 'Hijacked title' }, agentUser),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('returns 404 for an archived or missing listing', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(null);
      await expect(service.remove('nope', agentUser)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it.each(['DRAFT', 'REJECTED'])('edits a %s listing', async (state) => {
      mockPrisma.listing.findFirst.mockResolvedValue(makeListing({ state }));
      mockPrisma.listing.update.mockResolvedValue(makeListing({ state }));

      await service.update('listing-1', { totalPrice: 5500000 }, agentUser);

      expect(mockPrisma.listing.update.mock.calls[0][0].data).toEqual({
        totalPrice: 5500000,
      });
    });

    it.each(['PENDING_REVIEW', 'APPROVED'])(
      'refuses to change a %s listing or its images (OQ-07)',
      async (state) => {
        mockPrisma.listing.findFirst.mockResolvedValue(makeListing({ state }));

        for (const attempt of [
          () => service.update('listing-1', { title: 'New' }, agentUser),
          () => service.addImage('listing-1', { fileRef: 'x' }, agentUser),
          () => service.removeImage('listing-1', 'img-a', agentUser),
          () =>
            service.reorderImages(
              'listing-1',
              { imageIds: ['img-b', 'img-a'] },
              agentUser,
            ),
        ]) {
          await expect(attempt()).rejects.toBeInstanceOf(ConflictException);
        }
        expect(mockPrisma.$transaction).not.toHaveBeenCalled();
      },
    );

    it('refuses an edit that lost the race against a submission', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(makeListing());
      mockPrisma.listing.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.update('listing-1', { title: 'New' }, agentUser),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(mockPrisma.listing.update).not.toHaveBeenCalled();
    });
  });

  describe('submit', () => {
    it('moves a draft to PENDING_REVIEW and logs it', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(makeListing());
      mockPrisma.listing.update.mockResolvedValue(
        makeListing({ state: 'PENDING_REVIEW' }),
      );

      const result = await service.submit('listing-1', agentUser);

      expect(result.state).toBe('PENDING_REVIEW');
      expect(mockPrisma.listing.update.mock.calls[0][0].data).toEqual({
        state: 'PENDING_REVIEW',
        rejectionReason: null,
      });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ action: 'LISTING_SUBMITTED' }),
      });
    });

    it('allows resubmitting a rejected listing', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(
        makeListing({ state: 'REJECTED', rejectionReason: 'Blurry photos' }),
      );
      mockPrisma.listing.update.mockResolvedValue(
        makeListing({ state: 'PENDING_REVIEW' }),
      );
      await expect(
        service.submit('listing-1', agentUser),
      ).resolves.toBeDefined();
    });

    it.each(['PENDING_REVIEW', 'APPROVED'])(
      'refuses to submit a %s listing',
      async (state) => {
        mockPrisma.listing.findFirst.mockResolvedValue(makeListing({ state }));
        await expect(
          service.submit('listing-1', agentUser),
        ).rejects.toBeInstanceOf(ConflictException);
      },
    );

    it('requires at least one image', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(
        makeListing({ images: [] }),
      );
      await expect(
        service.submit('listing-1', agentUser),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('remove', () => {
    it('soft-deletes and logs the archive', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(makeListing());

      const result = await service.remove('listing-1', agentUser);

      expect(result.deletedAt).toBeInstanceOf(Date);
      expect(mockPrisma.listing.update).toHaveBeenCalledWith({
        where: { id: 'listing-1' },
        data: { deletedAt: result.deletedAt },
      });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ action: 'LISTING_ARCHIVED' }),
      });
    });
  });

  describe('gallery', () => {
    beforeEach(() => {
      mockPrisma.listing.findFirst.mockResolvedValue(makeListing());
      mockPrisma.listingImage.findMany.mockResolvedValue([]);
    });

    it('appends an image at the end when no position is given', async () => {
      mockPrisma.listingImage.count.mockResolvedValue(2);

      await service.addImage('listing-1', { fileRef: 'c.jpg' }, agentUser);

      expect(mockPrisma.listingImage.create).toHaveBeenCalledWith({
        data: { listingId: 'listing-1', fileRef: 'c.jpg', position: 2 },
      });
    });

    it('inserts at a position and shifts later images down', async () => {
      mockPrisma.listingImage.count.mockResolvedValue(2);

      await service.addImage(
        'listing-1',
        { fileRef: 'cover.jpg', position: 0 },
        agentUser,
      );

      expect(mockPrisma.listingImage.updateMany).toHaveBeenCalledWith({
        where: { listingId: 'listing-1', position: { gte: 0 } },
        data: { position: { increment: 1 } },
      });
      expect(
        mockPrisma.listingImage.create.mock.calls[0][0].data.position,
      ).toBe(0);
    });

    it('enforces the image limit', async () => {
      mockPrisma.listingImage.count.mockResolvedValue(20);
      await expect(
        service.addImage('listing-1', { fileRef: 'x.jpg' }, agentUser),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('reorders when given exactly the listing images', async () => {
      await service.reorderImages(
        'listing-1',
        { imageIds: ['img-b', 'img-a'] },
        agentUser,
      );

      expect(mockPrisma.listingImage.update).toHaveBeenNthCalledWith(1, {
        where: { id: 'img-b' },
        data: { position: 0 },
      });
      expect(mockPrisma.listingImage.update).toHaveBeenNthCalledWith(2, {
        where: { id: 'img-a' },
        data: { position: 1 },
      });
    });

    it.each([[['img-a']], [['img-a', 'img-x']], [['img-a', 'img-b', 'img-x']]])(
      'rejects a reorder with the wrong set of ids: %j',
      async (imageIds) => {
        await expect(
          service.reorderImages('listing-1', { imageIds }, agentUser),
        ).rejects.toBeInstanceOf(BadRequestException);
        expect(mockPrisma.listingImage.update).not.toHaveBeenCalled();
      },
    );

    it('removes an image and closes the gap', async () => {
      await service.removeImage('listing-1', 'img-a', agentUser);

      expect(mockPrisma.listingImage.delete).toHaveBeenCalledWith({
        where: { id: 'img-a' },
      });
      expect(mockPrisma.listingImage.updateMany).toHaveBeenCalledWith({
        where: { listingId: 'listing-1', position: { gt: 0 } },
        data: { position: { decrement: 1 } },
      });
    });

    it('404s for an image that belongs to another listing', async () => {
      await expect(
        service.removeImage('listing-1', 'img-x', agentUser),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('buyer signals (view, save, unsave, saved/all)', () => {
    it('logs a VIEW activity event for an approved listing', async () => {
      const occurredAt = new Date('2026-12-07T10:00:00Z');
      mockPrisma.listing.findFirst.mockResolvedValue({ id: 'listing-1' });
      mockPrisma.activityEvent.create.mockResolvedValue({
        id: 'evt-1',
        eventType: 'VIEW',
        occurredAt,
      });

      const result = await service.logView('listing-1', 'buyer-1');

      expect(mockPrisma.activityEvent.create).toHaveBeenCalledWith({
        data: {
          buyerId: 'buyer-1',
          listingId: 'listing-1',
          eventType: 'VIEW',
        },
      });
      expect(result).toEqual({
        recorded: true,
        eventType: 'VIEW',
        listingId: 'listing-1',
        occurredAt,
      });
    });

    it('throws NotFoundException when logging view for non-approved listing', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(null);

      await expect(
        service.logView('listing-draft', 'buyer-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('saves a listing and creates a SAVE activity event', async () => {
      const savedAt = new Date('2026-12-07T10:00:00Z');
      mockPrisma.listing.findFirst.mockResolvedValue({ id: 'listing-1' });
      mockPrisma.savedListing.findUnique.mockResolvedValue(null);
      mockPrisma.savedListing.create.mockResolvedValue({
        id: 'sav-1',
        savedAt,
      });
      mockPrisma.activityEvent.create.mockResolvedValue({ id: 'evt-2' });

      const result = await service.saveListing('listing-1', 'buyer-1');

      expect(mockPrisma.savedListing.create).toHaveBeenCalledWith({
        data: { buyerId: 'buyer-1', listingId: 'listing-1' },
      });
      expect(mockPrisma.activityEvent.create).toHaveBeenCalledWith({
        data: {
          buyerId: 'buyer-1',
          listingId: 'listing-1',
          eventType: 'SAVE',
        },
      });
      expect(result).toEqual({
        saved: true,
        alreadySaved: false,
        listingId: 'listing-1',
        savedAt,
      });
    });

    it('is idempotent when saving an already-saved listing', async () => {
      const savedAt = new Date('2026-12-07T09:00:00Z');
      mockPrisma.listing.findFirst.mockResolvedValue({ id: 'listing-1' });
      mockPrisma.savedListing.findUnique.mockResolvedValue({
        id: 'sav-1',
        savedAt,
      });

      const result = await service.saveListing('listing-1', 'buyer-1');

      expect(mockPrisma.savedListing.create).not.toHaveBeenCalled();
      expect(result.alreadySaved).toBe(true);
    });

    it('unsaves a listing and logs an UNSAVE activity event', async () => {
      mockPrisma.savedListing.findUnique.mockResolvedValue({ id: 'sav-1' });
      mockPrisma.savedListing.delete.mockResolvedValue({ id: 'sav-1' });
      mockPrisma.activityEvent.create.mockResolvedValue({ id: 'evt-3' });

      const result = await service.unsaveListing('listing-1', 'buyer-1');

      expect(mockPrisma.savedListing.delete).toHaveBeenCalledWith({
        where: {
          buyerId_listingId: { buyerId: 'buyer-1', listingId: 'listing-1' },
        },
      });
      expect(mockPrisma.activityEvent.create).toHaveBeenCalledWith({
        data: {
          buyerId: 'buyer-1',
          listingId: 'listing-1',
          eventType: 'UNSAVE',
        },
      });
      expect(result).toEqual({ saved: false, listingId: 'listing-1' });
    });

    it('returns paginated saved properties for buyer', async () => {
      const savedAt = new Date('2026-12-07T10:00:00Z');
      mockPrisma.savedListing.findMany.mockResolvedValue([
        {
          savedAt,
          listing: makeListing({ state: 'APPROVED' }),
        },
      ]);
      mockPrisma.savedListing.count.mockResolvedValue(1);

      const result = await service.getSavedListings(
        { page: 1, limit: 10 },
        'buyer-1',
      );

      expect(result.items).toHaveLength(1);
      expect(result.items[0].savedAt).toEqual(savedAt);
      expect(result.items[0].totalPrice).toBe(6000000);
      expect(result.total).toBe(1);
    });
  });
});
