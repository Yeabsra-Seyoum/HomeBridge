import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { SortOrder } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import {
  ListingState,
  Prisma,
  VerificationState,
} from '../../generated/prisma/client';
import { CompaniesService } from './companies.service';

describe('CompaniesService', () => {
  let service: CompaniesService;

  const mockPrisma = {
    company: {
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
    },
    agent: {
      groupBy: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    listing: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CompaniesService(mockPrisma as unknown as PrismaService);
    mockPrisma.$transaction.mockImplementation(
      (work: Promise<unknown>[] | ((tx: typeof mockPrisma) => unknown)) =>
        typeof work === 'function' ? work(mockPrisma) : Promise.all(work),
    );
  });

  describe('listPublicCompanies', () => {
    it('returns paginated APPROVED companies with activeListingsCount', async () => {
      mockPrisma.company.findMany.mockResolvedValue([
        {
          id: 'cmp-1',
          legalName: 'Addis Prime PLC',
          address: 'Bole, Addis Ababa',
          contactEmail: 'info@addisprime.et',
          contactPhone: '+251911000000',
          verificationState: VerificationState.APPROVED,
          createdAt: new Date('2026-12-01T00:00:00Z'),
          updatedAt: new Date('2026-12-01T00:00:00Z'),
          _count: { listings: 4 },
        },
      ]);
      mockPrisma.company.count.mockResolvedValue(1);

      const result = await service.listPublicCompanies({
        page: 1,
        limit: 10,
        search: 'Addis',
        sortBy: 'legalName',
        sortOrder: SortOrder.ASC,
      });

      expect(mockPrisma.company.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            verificationState: VerificationState.APPROVED,
            user: { deletedAt: null },
          }),
          orderBy: { legalName: 'asc' },
          skip: 0,
          take: 10,
        }),
      );
      expect(result.items).toHaveLength(1);
      expect(result.items[0].activeListingsCount).toBe(4);
      expect(result.items[0]).not.toHaveProperty('_count');
      expect(result.total).toBe(1);
    });
  });

  describe('getPublicCompanyProfile', () => {
    it('throws NotFoundException when verified company does not exist', async () => {
      mockPrisma.company.findFirst.mockResolvedValue(null);

      await expect(service.getPublicCompanyProfile('cmp-404')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('returns company profile with activeListingsCount and approvedAgentsCount', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        id: 'cmp-1',
        legalName: 'Addis Prime PLC',
        address: 'Bole',
        contactEmail: 'info@addisprime.et',
        contactPhone: '+251911000000',
        verificationState: VerificationState.APPROVED,
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: { listings: 6, agents: 3 },
      });

      const result = await service.getPublicCompanyProfile('cmp-1');

      expect(result.activeListingsCount).toBe(6);
      expect(result.approvedAgentsCount).toBe(3);
      expect(result).not.toHaveProperty('_count');
    });
  });

  describe('listCompanyApprovedListings', () => {
    it('throws NotFoundException if company is not verified or missing', async () => {
      mockPrisma.company.findFirst.mockResolvedValue(null);

      await expect(
        service.listCompanyApprovedListings('cmp-1', { page: 1, limit: 10 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns paginated APPROVED listings with numeric Decimal fields', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({ id: 'cmp-1' });
      mockPrisma.listing.findMany.mockResolvedValue([
        {
          id: 'lst-1',
          companyId: 'cmp-1',
          state: ListingState.APPROVED,
          title: 'Bole Penthouse',
          sizeM2: new Prisma.Decimal('145.50'),
          totalPrice: new Prisma.Decimal('12500000.00'),
          images: [],
          agent: {
            id: 'agt-1',
            verificationState: VerificationState.APPROVED,
            user: {
              id: 'usr-2',
              fullName: 'Sara Tadesse',
              email: 'sara@addisprime.et',
              phone: '+251911223344',
            },
          },
        },
      ]);
      mockPrisma.listing.count.mockResolvedValue(1);

      const result = await service.listCompanyApprovedListings('cmp-1', {
        page: 1,
        limit: 10,
      });

      expect(result.items[0].sizeM2).toBe(145.5);
      expect(result.items[0].totalPrice).toBe(12500000);
      expect(result.total).toBe(1);
    });
  });

  describe('getMyCompany', () => {
    it('returns own company info with teamStats and activeListingsCount', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        id: 'cmp-1',
        userId: 'usr-1',
        legalName: 'Addis Prime PLC',
        registrationNumber: 'TIN-12345',
        address: 'Bole',
        contactEmail: 'info@addisprime.et',
        contactPhone: '+251911000000',
        proofDocumentRef: 'uploads/proof.pdf',
        verificationState: VerificationState.APPROVED,
        decisionReason: null,
        decidedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      mockPrisma.agent.groupBy.mockResolvedValue([
        { verificationState: VerificationState.PENDING, _count: { _all: 2 } },
        { verificationState: VerificationState.APPROVED, _count: { _all: 5 } },
        { verificationState: VerificationState.REJECTED, _count: { _all: 1 } },
      ]);
      mockPrisma.listing.count.mockResolvedValue(7);

      const result = await service.getMyCompany('usr-1');

      expect(result.teamStats).toEqual({
        totalAgents: 8,
        pendingAgents: 2,
        approvedAgents: 5,
        rejectedAgents: 1,
      });
      expect(result.activeListingsCount).toBe(7);
    });
  });

  describe('listMyAgents', () => {
    it('filters company agent roster by verificationState and search', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({ id: 'cmp-1' });
      mockPrisma.agent.findMany.mockResolvedValue([
        {
          id: 'agt-1',
          userId: 'usr-2',
          companyId: 'cmp-1',
          verificationState: VerificationState.PENDING,
          decisionReason: null,
          decidedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          user: {
            id: 'usr-2',
            fullName: 'Sara Tadesse',
            email: 'sara@addisprime.et',
            phone: '+251911223344',
            createdAt: new Date(),
          },
        },
      ]);
      mockPrisma.agent.count.mockResolvedValue(1);

      const result = await service.listMyAgents('usr-1', {
        verificationState: VerificationState.PENDING,
        search: 'Sara',
        page: 1,
        limit: 10,
      });

      expect(mockPrisma.agent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            companyId: 'cmp-1',
            verificationState: VerificationState.PENDING,
          }),
        }),
      );
      expect(result.items).toHaveLength(1);
    });
  });

  describe('updateAgentStatus', () => {
    it('throws ForbiddenException when agent belongs to another company', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        id: 'cmp-1',
        verificationState: VerificationState.APPROVED,
      });
      mockPrisma.agent.findFirst.mockResolvedValue({
        id: 'agt-1',
        companyId: 'cmp-other',
        verificationState: VerificationState.PENDING,
      });

      await expect(
        service.updateAgentStatus('usr-1', 'agt-1', {
          status: VerificationState.APPROVED,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it.each([VerificationState.PENDING, VerificationState.REJECTED])(
      'refuses any decision by a %s company',
      async (verificationState) => {
        mockPrisma.company.findFirst.mockResolvedValue({
          id: 'cmp-1',
          verificationState,
        });

        await expect(
          service.updateAgentStatus('usr-1', 'agt-1', {
            status: VerificationState.APPROVED,
          }),
        ).rejects.toThrow(ForbiddenException);
      },
    );

    it.each([VerificationState.APPROVED, VerificationState.REJECTED])(
      'refuses to decide an agent that is already %s (OQ-09)',
      async (verificationState) => {
        mockPrisma.company.findFirst.mockResolvedValue({
          id: 'cmp-1',
          verificationState: VerificationState.APPROVED,
        });
        mockPrisma.agent.findFirst.mockResolvedValue({
          id: 'agt-1',
          companyId: 'cmp-1',
          verificationState,
        });

        await expect(
          service.updateAgentStatus('usr-1', 'agt-1', {
            status: VerificationState.REJECTED,
            reason: 'Left the company',
          }),
        ).rejects.toThrow(ConflictException);
        expect(mockPrisma.agent.updateMany).not.toHaveBeenCalled();
      },
    );

    it('needs a reason to reject', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        id: 'cmp-1',
        verificationState: VerificationState.APPROVED,
      });
      mockPrisma.agent.findFirst.mockResolvedValue({
        id: 'agt-1',
        companyId: 'cmp-1',
        verificationState: VerificationState.PENDING,
      });

      await expect(
        service.updateAgentStatus('usr-1', 'agt-1', {
          status: VerificationState.REJECTED,
          reason: '  ',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('updates agent status and logs an AuditLog entry in a transaction', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        id: 'cmp-1',
        verificationState: VerificationState.APPROVED,
      });
      mockPrisma.agent.findFirst.mockResolvedValue({
        id: 'agt-1',
        companyId: 'cmp-1',
        verificationState: VerificationState.PENDING,
      });
      mockPrisma.agent.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.agent.findUniqueOrThrow.mockResolvedValue({
        id: 'agt-1',
        userId: 'usr-2',
        companyId: 'cmp-1',
        verificationState: VerificationState.REJECTED,
        decisionReason: 'Incomplete license',
        decidedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        user: {
          id: 'usr-2',
          fullName: 'Sara Tadesse',
          email: 'sara@addisprime.et',
          phone: '+251911223344',
          createdAt: new Date(),
        },
      });
      mockPrisma.auditLog.create.mockResolvedValue({ id: 'aud-1' });

      const result = await service.updateAgentStatus('usr-1', 'agt-1', {
        status: VerificationState.REJECTED,
        reason: 'Incomplete license',
      });

      expect(mockPrisma.agent.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'agt-1', verificationState: 'PENDING' },
          data: expect.objectContaining({
            verificationState: VerificationState.REJECTED,
            decisionReason: 'Incomplete license',
          }),
        }),
      );
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            entityType: 'Agent',
            entityId: 'agt-1',
            action: 'AGENT_REJECTED',
            previousStatus: VerificationState.PENDING,
            newStatus: VerificationState.REJECTED,
            actorId: 'usr-1',
            reason: 'Incomplete license',
          }),
        }),
      );
      expect(result.verificationState).toBe(VerificationState.REJECTED);
    });
  });
});
