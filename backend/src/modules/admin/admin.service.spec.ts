import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;

  const mockPrisma = {
    company: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      groupBy: jest.fn(),
    },
    auditLog: { create: jest.fn(), findMany: jest.fn(), count: jest.fn() },
    user: { groupBy: jest.fn(), count: jest.fn() },
    agent: { groupBy: jest.fn() },
    listing: { groupBy: jest.fn(), count: jest.fn() },
    contract: { groupBy: jest.fn() },
    payment: { groupBy: jest.fn() },
    $transaction: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AdminService(mockPrisma as unknown as PrismaService);
    mockPrisma.$transaction.mockImplementation((arg: unknown) =>
      typeof arg === 'function'
        ? (arg as (tx: unknown) => unknown)(mockPrisma)
        : Promise.all(arg as Promise<unknown>[]),
    );
    mockPrisma.company.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.company.findUniqueOrThrow.mockResolvedValue({ id: 'co-1' });
  });

  describe('verifyCompany', () => {
    it('approves a pending company and audits it', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        verificationState: 'PENDING',
      });

      await service.verifyCompany('co-1', { state: 'APPROVED' }, 'admin-1');

      expect(mockPrisma.company.updateMany).toHaveBeenCalledWith({
        where: { id: 'co-1', verificationState: 'PENDING' },
        data: {
          verificationState: 'APPROVED',
          decisionReason: null,
          decidedBy: 'admin-1',
          decidedAt: expect.any(Date),
        },
      });
      expect(mockPrisma.auditLog.create.mock.calls[0][0].data).toEqual({
        entityType: 'Company',
        entityId: 'co-1',
        action: 'COMPANY_APPROVED',
        actorId: 'admin-1',
        previousStatus: 'PENDING',
        newStatus: 'APPROVED',
        reason: null,
      });
    });

    it('logs rejecting an approved company as a revocation', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        verificationState: 'APPROVED',
      });

      await service.verifyCompany(
        'co-1',
        { state: 'REJECTED', reason: ' License expired ' },
        'admin-1',
      );

      expect(mockPrisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
        action: 'COMPANY_VERIFICATION_REVOKED',
        reason: 'License expired',
      });
    });

    it('needs a reason to reject', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        verificationState: 'PENDING',
      });
      await expect(
        service.verifyCompany('co-1', { state: 'REJECTED', reason: '  ' }, 'a'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses to repeat the current decision', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        verificationState: 'APPROVED',
      });
      await expect(
        service.verifyCompany('co-1', { state: 'APPROVED' }, 'a'),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('409s when another admin decided first, without auditing', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        verificationState: 'PENDING',
      });
      mockPrisma.company.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.verifyCompany('co-1', { state: 'APPROVED' }, 'a'),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
    });

    it('404s for unknown or deactivated companies', async () => {
      mockPrisma.company.findFirst.mockResolvedValue(null);
      await expect(
        service.verifyCompany('co-x', { state: 'APPROVED' }, 'a'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(mockPrisma.company.findFirst.mock.calls[0][0].where).toEqual({
        id: 'co-x',
        user: { deletedAt: null },
      });
    });
  });

  it('listCompanies defaults to the PENDING queue, oldest first', async () => {
    mockPrisma.company.findMany.mockResolvedValue([]);
    mockPrisma.company.count.mockResolvedValue(0);

    await service.listCompanies({});

    const args = mockPrisma.company.findMany.mock.calls[0][0];
    expect(args.where).toEqual({
      verificationState: 'PENDING',
      user: { deletedAt: null },
    });
    expect(args.orderBy[0]).toEqual({ updatedAt: 'asc' });
  });

  describe('getAuditLogs', () => {
    beforeEach(() => {
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);
    });

    it('combines every filter', async () => {
      const fromDate = new Date('2026-12-01T00:00:00Z');
      const toDate = new Date('2026-12-31T23:59:59.999Z');

      await service.getAuditLogs({
        entityType: 'listing',
        entityId: 'e1',
        actorId: 'a1',
        action: 'listing_approved',
        fromDate,
        toDate,
        page: 2,
        limit: 5,
      });

      const args = mockPrisma.auditLog.findMany.mock.calls[0][0];
      expect(args.where).toEqual({
        entityType: { equals: 'listing', mode: 'insensitive' },
        entityId: 'e1',
        actorId: 'a1',
        action: { equals: 'listing_approved', mode: 'insensitive' },
        occurredAt: { gte: fromDate, lte: toDate },
      });
      expect(args.orderBy[0]).toEqual({ occurredAt: 'desc' });
      expect(args.skip).toBe(5);
    });

    it('rejects a date range that ends before it starts', async () => {
      await expect(
        service.getAuditLogs({
          fromDate: new Date('2026-12-10'),
          toDate: new Date('2026-12-01'),
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  it('getMetrics fills every enum key and keeps money per currency', async () => {
    mockPrisma.user.groupBy.mockResolvedValue([
      { role: 'BUYER', _count: { _all: 7 } },
      { role: 'AGENT', _count: { _all: 2 } },
    ]);
    mockPrisma.user.count.mockResolvedValueOnce(1).mockResolvedValueOnce(4);
    mockPrisma.company.groupBy.mockResolvedValue([
      { verificationState: 'PENDING', _count: { _all: 3 } },
    ]);
    mockPrisma.agent.groupBy.mockResolvedValue([]);
    mockPrisma.listing.groupBy.mockResolvedValue([
      { state: 'APPROVED', _count: { _all: 5 } },
      { state: 'PENDING_REVIEW', _count: { _all: 2 } },
    ]);
    mockPrisma.listing.count.mockResolvedValue(1);
    mockPrisma.contract.groupBy.mockResolvedValue([]);
    mockPrisma.payment.groupBy.mockResolvedValue([
      {
        status: 'PAID',
        currency: 'ETB',
        _count: { _all: 2 },
        _sum: { amount: new Prisma.Decimal('1500000.50') },
      },
      {
        status: 'VERIFIED',
        currency: 'ETB',
        _count: { _all: 1 },
        _sum: { amount: new Prisma.Decimal('500000') },
      },
      {
        status: 'PENDING',
        currency: 'USD',
        _count: { _all: 1 },
        _sum: { amount: new Prisma.Decimal('2000') },
      },
    ]);

    const metrics = await service.getMetrics();

    expect(metrics.users).toEqual({
      total: 9,
      byRole: { ADMIN: 0, COMPANY: 0, AGENT: 2, BUYER: 7 },
      deactivated: 1,
      newLast30Days: 4,
    });
    expect(metrics.companies.byVerificationState).toEqual({
      PENDING: 3,
      APPROVED: 0,
      REJECTED: 0,
    });
    expect(metrics.listings).toEqual({
      total: 7,
      byState: { DRAFT: 0, PENDING_REVIEW: 2, APPROVED: 5, REJECTED: 0 },
      archived: 1,
    });
    expect(metrics.contracts.byState).toEqual({
      DRAFT: 0,
      AWAITING_SIGNATURES: 0,
      SIGNED: 0,
    });
    expect(metrics.transactions.total).toBe(4);
    expect(metrics.transactions.byStatus.PAID).toEqual({
      count: 2,
      amountByCurrency: { ETB: 1500000.5 },
    });
    expect(metrics.transactions.byStatus.FAILED.count).toBe(0);
    // Only PAID + VERIFIED count as settled; USD stays separate
    expect(metrics.transactions.settledVolume).toEqual({ ETB: 2000000.5 });
  });
});
