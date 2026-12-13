import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { SortOrder } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;

  const mockPrisma = {
    user: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    buyerPreference: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const profile = {
    id: 'user-1',
    email: 'buyer@homebridge.et',
    fullName: 'Abebe Bikila',
    phone: '+251911223344',
    role: Role.BUYER,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
  };

  const storedPreference = {
    id: 'pref-1',
    buyerId: 'user-1',
    budgetMin: new Prisma.Decimal('2000000.00'),
    budgetMax: new Prisma.Decimal('8000000.00'),
    locations: ['Bole'],
    propertyTypes: ['APARTMENT'],
    bedrooms: 2,
    sizeMin: null,
    sizeMax: new Prisma.Decimal('150.50'),
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UsersService(mockPrisma as unknown as PrismaService);
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );
  });

  describe('getProfile', () => {
    it('returns the active user without the password hash', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(profile);

      await expect(service.getProfile('user-1')).resolves.toEqual(profile);

      const args = mockPrisma.user.findFirst.mock.calls[0][0];
      expect(args.where).toEqual({ id: 'user-1', deletedAt: null });
      expect(args.select.passwordHash).toBeUndefined();
    });

    it('throws NotFound for a missing or deactivated user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      await expect(service.getProfile('gone')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('updateProfile', () => {
    beforeEach(() => mockPrisma.user.findFirst.mockResolvedValue(profile));

    it('updates only the fields that were sent', async () => {
      mockPrisma.user.update.mockResolvedValue({
        ...profile,
        fullName: 'New Name',
      });

      await service.updateProfile('user-1', { fullName: 'New Name' });

      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'user-1' },
          data: { fullName: 'New Name' },
        }),
      );
    });

    it('clears the phone when an empty string or null is sent', async () => {
      mockPrisma.user.update.mockResolvedValue({ ...profile, phone: null });

      await service.updateProfile('user-1', { phone: '' });
      await service.updateProfile('user-1', { phone: null });

      for (const call of mockPrisma.user.update.mock.calls) {
        expect(call[0].data).toEqual({ phone: null });
      }
    });

    it('returns the current profile without writing when the body is empty', async () => {
      await expect(service.updateProfile('user-1', {})).resolves.toEqual(
        profile,
      );
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
    });
  });

  describe('getPreferences', () => {
    it('returns null when the buyer has none saved', async () => {
      mockPrisma.buyerPreference.findUnique.mockResolvedValue(null);
      await expect(service.getPreferences('user-1')).resolves.toBeNull();
    });

    it('converts decimal columns to numbers', async () => {
      mockPrisma.buyerPreference.findUnique.mockResolvedValue(storedPreference);

      const result = await service.getPreferences('user-1');

      expect(result).toMatchObject({
        budgetMin: 2000000,
        budgetMax: 8000000,
        sizeMin: null,
        sizeMax: 150.5,
        locations: ['Bole'],
      });
    });
  });

  describe('upsertPreferences', () => {
    it('creates preferences for a buyer who has none', async () => {
      mockPrisma.buyerPreference.findUnique.mockResolvedValue(null);
      mockPrisma.buyerPreference.upsert.mockResolvedValue(storedPreference);

      await service.upsertPreferences('user-1', {
        budgetMin: 2000000,
        locations: ['Bole'],
      });

      expect(mockPrisma.buyerPreference.upsert).toHaveBeenCalledWith({
        where: { buyerId: 'user-1' },
        create: { buyerId: 'user-1', budgetMin: 2000000, locations: ['Bole'] },
        update: { budgetMin: 2000000, locations: ['Bole'] },
      });
    });

    it('passes null through so a value can be cleared', async () => {
      mockPrisma.buyerPreference.findUnique.mockResolvedValue(storedPreference);
      mockPrisma.buyerPreference.upsert.mockResolvedValue(storedPreference);

      await service.upsertPreferences('user-1', {
        bedrooms: null,
        locations: [],
      });

      expect(mockPrisma.buyerPreference.upsert.mock.calls[0][0].update).toEqual(
        { bedrooms: null, locations: [] },
      );
    });

    it('rejects budgetMin greater than budgetMax in the same request', async () => {
      mockPrisma.buyerPreference.findUnique.mockResolvedValue(null);

      await expect(
        service.upsertPreferences('user-1', {
          budgetMin: 9000000,
          budgetMax: 1000000,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockPrisma.buyerPreference.upsert).not.toHaveBeenCalled();
    });

    it('rejects a new min that exceeds the stored max', async () => {
      mockPrisma.buyerPreference.findUnique.mockResolvedValue(storedPreference);

      await expect(
        service.upsertPreferences('user-1', { sizeMin: 200 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('allows a new min once the stored max is cleared', async () => {
      mockPrisma.buyerPreference.findUnique.mockResolvedValue(storedPreference);
      mockPrisma.buyerPreference.upsert.mockResolvedValue(storedPreference);

      await expect(
        service.upsertPreferences('user-1', { sizeMin: 200, sizeMax: null }),
      ).resolves.toBeDefined();
    });
  });

  describe('findAll', () => {
    it('excludes deactivated users and applies role, search and paging', async () => {
      mockPrisma.user.findMany.mockResolvedValue([profile]);
      mockPrisma.user.count.mockResolvedValue(11);

      const result = await service.findAll({
        page: 2,
        limit: 5,
        role: Role.BUYER,
        search: 'abebe',
        sortBy: 'fullName',
        sortOrder: SortOrder.ASC,
      });

      const args = mockPrisma.user.findMany.mock.calls[0][0];
      expect(args.where.deletedAt).toBeNull();
      expect(args.where.role).toBe(Role.BUYER);
      expect(args.where.OR).toHaveLength(3);
      expect(args.orderBy).toEqual({ fullName: 'asc' });
      expect(args.skip).toBe(5);
      expect(args.take).toBe(5);
      expect(args.select.passwordHash).toBeUndefined();

      expect(result).toMatchObject({
        items: [profile],
        total: 11,
        page: 2,
        limit: 5,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      });
    });
  });

  describe('deactivate', () => {
    it('sets deletedAt and writes an audit log entry', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-1',
        role: Role.BUYER,
      });

      const result = await service.deactivate('user-1', 'admin-1');

      expect(result.id).toBe('user-1');
      expect(result.deletedAt).toBeInstanceOf(Date);
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { deletedAt: result.deletedAt },
      });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          entityType: 'User',
          entityId: 'user-1',
          action: 'USER_DEACTIVATED',
          actorId: 'admin-1',
        }),
      });
    });

    it('refuses to let an admin deactivate themselves', async () => {
      await expect(
        service.deactivate('admin-1', 'admin-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(mockPrisma.user.findFirst).not.toHaveBeenCalled();
    });

    it('refuses to deactivate another admin', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'admin-2',
        role: Role.ADMIN,
      });
      await expect(
        service.deactivate('admin-2', 'admin-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws NotFound for a missing or already deactivated user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      await expect(
        service.deactivate('user-x', 'admin-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });
});
