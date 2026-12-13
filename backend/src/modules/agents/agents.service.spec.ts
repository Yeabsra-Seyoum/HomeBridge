import { NotFoundException } from '@nestjs/common';
import { SortOrder } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import {
  ContractState,
  ContractType,
  ListingState,
  Prisma,
  VerificationState,
} from '../../generated/prisma/client';
import { AgentsService } from './agents.service';

describe('AgentsService', () => {
  let service: AgentsService;
  let mockPrisma: any;

  const decimal = (value: number) => ({
    toNumber: () => value,
  });

  const makeAgentRecord = (overrides: Record<string, any> = {}) => ({
    id: 'agt-1',
    userId: 'usr-1',
    companyId: 'cmp-1',
    verificationState: VerificationState.APPROVED,
    decisionReason: null,
    decidedAt: new Date('2026-12-01T10:00:00Z'),
    createdAt: new Date('2026-12-01T09:00:00Z'),
    updatedAt: new Date('2026-12-01T10:00:00Z'),
    user: {
      id: 'usr-1',
      fullName: 'Abebe Kebede',
      email: 'abebe@homebridge.et',
      phone: '+251911223344',
      createdAt: new Date('2026-12-01T09:00:00Z'),
    },
    company: {
      id: 'cmp-1',
      legalName: 'Addis Prime Real Estate',
      address: 'Bole, Addis Ababa',
      contactEmail: 'info@addisprime.et',
      contactPhone: '+251911000000',
      verificationState: VerificationState.APPROVED,
    },
    ...overrides,
  });

  beforeEach(() => {
    mockPrisma = {
      agent: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        count: jest.fn(),
      },
      listing: {
        findMany: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      contract: {
        findMany: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      conversation: {
        findMany: jest.fn(),
        count: jest.fn(),
      },
      $transaction: jest.fn((ops: Promise<any>[]) => Promise.all(ops)),
    };

    service = new AgentsService(mockPrisma as unknown as PrismaService);
  });

  describe('listPublicAgents', () => {
    it('returns paginated verified agents belonging to approved companies', async () => {
      mockPrisma.agent.findMany.mockResolvedValue([
        {
          ...makeAgentRecord(),
          _count: { listings: 4 },
        },
      ]);
      mockPrisma.agent.count.mockResolvedValue(1);

      const result = await service.listPublicAgents({
        page: 1,
        limit: 10,
        companyId: 'cmp-1',
        search: 'Abebe',
        sortBy: 'fullName',
        sortOrder: SortOrder.ASC,
      });

      expect(mockPrisma.agent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            verificationState: VerificationState.APPROVED,
            companyId: 'cmp-1',
            company: expect.objectContaining({
              verificationState: VerificationState.APPROVED,
            }),
          }),
          orderBy: { user: { fullName: 'asc' } },
          skip: 0,
          take: 10,
        }),
      );
      expect(result.items).toHaveLength(1);
      expect(result.items[0].activeListingsCount).toBe(4);
      expect(result.total).toBe(1);
    });
  });

  describe('getPublicAgentProfile', () => {
    it('returns verified agent profile with activeListingsCount', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue({
        ...makeAgentRecord(),
        _count: { listings: 7 },
      });

      const result = await service.getPublicAgentProfile('agt-1');

      expect(result.id).toBe('agt-1');
      expect(result.activeListingsCount).toBe(7);
      expect(result.company.legalName).toBe('Addis Prime Real Estate');
    });

    it('throws NotFoundException when agent is not found or not approved', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(null);

      await expect(service.getPublicAgentProfile('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('listAgentApprovedListings', () => {
    it('throws NotFoundException when verified agent does not exist', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(null);

      await expect(
        service.listAgentApprovedListings('missing', { page: 1, limit: 10 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns paginated approved listings with numeric decimals', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue({ id: 'agt-1' });
      mockPrisma.listing.findMany.mockResolvedValue([
        {
          id: 'lst-1',
          title: 'Bole Apartment',
          sizeM2: decimal(145.5) as unknown as Prisma.Decimal,
          totalPrice: decimal(12500000) as unknown as Prisma.Decimal,
          images: [],
          company: {
            id: 'cmp-1',
            legalName: 'Addis Prime Real Estate',
            verificationState: VerificationState.APPROVED,
          },
        },
      ]);
      mockPrisma.listing.count.mockResolvedValue(1);

      const result = await service.listAgentApprovedListings('agt-1', {
        page: 1,
        limit: 10,
      });

      expect(result.items[0].sizeM2).toBe(145.5);
      expect(result.items[0].totalPrice).toBe(12500000);
      expect(result.total).toBe(1);
    });
  });

  describe('getMyAgent', () => {
    it('throws NotFoundException when user has no agent profile', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(null);

      await expect(service.getMyAgent('usr-missing')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('returns own agent profile with listings, contracts, and conversation stats', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(makeAgentRecord());
      mockPrisma.listing.groupBy.mockResolvedValue([
        { state: ListingState.DRAFT, _count: { _all: 2 } },
        { state: ListingState.PENDING_REVIEW, _count: { _all: 1 } },
        { state: ListingState.APPROVED, _count: { _all: 5 } },
        { state: ListingState.REJECTED, _count: { _all: 1 } },
      ]);
      mockPrisma.contract.groupBy.mockResolvedValue([
        { state: ContractState.DRAFT, _count: { _all: 1 } },
        { state: ContractState.AWAITING_SIGNATURES, _count: { _all: 2 } },
        { state: ContractState.SIGNED, _count: { _all: 3 } },
      ]);
      mockPrisma.conversation.count.mockResolvedValue(4);

      const result = await service.getMyAgent('usr-1');

      expect(result.id).toBe('agt-1');
      expect(result.listingsStats).toEqual({
        total: 9,
        draft: 2,
        pendingReview: 1,
        approved: 5,
        rejected: 1,
      });
      expect(result.contractsStats).toEqual({
        total: 6,
        draft: 1,
        awaitingSignatures: 2,
        signed: 3,
      });
      expect(result.activeConversationsCount).toBe(4);
    });
  });

  describe('getMyDashboard', () => {
    it('returns agent dashboard overview with recent activity', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(makeAgentRecord());
      mockPrisma.listing.groupBy.mockResolvedValue([
        { state: ListingState.APPROVED, _count: { _all: 2 } },
      ]);
      mockPrisma.contract.groupBy.mockResolvedValue([
        { state: ContractState.SIGNED, _count: { _all: 1 } },
      ]);
      mockPrisma.conversation.count.mockResolvedValue(1);
      mockPrisma.listing.findMany.mockResolvedValue([
        {
          id: 'lst-1',
          title: 'CMC Villa',
          sizeM2: decimal(320),
          totalPrice: decimal(25000000),
          images: [],
        },
      ]);
      mockPrisma.conversation.findMany.mockResolvedValue([
        {
          id: 'conv-1',
          buyerId: 'buyer-1',
          agentId: 'agt-1',
          buyer: {
            id: 'buyer-1',
            fullName: 'Sara',
            email: 'sara@et',
            phone: null,
          },
          listing: {
            id: 'lst-1',
            title: 'CMC Villa',
            city: 'Addis Ababa',
            subCity: 'Yeka',
            totalPrice: decimal(25000000),
            currency: 'ETB',
          },
          messages: [{ id: 'msg-1', body: 'Is it still available?' }],
        },
      ]);
      mockPrisma.contract.findMany.mockResolvedValue([
        {
          id: 'cnt-1',
          type: ContractType.RESERVATION,
          state: ContractState.SIGNED,
          agreedPrice: decimal(24500000),
        },
      ]);

      const result = await service.getMyDashboard('usr-1');

      expect(result.profile.id).toBe('agt-1');
      expect(result.recentListings[0].totalPrice).toBe(25000000);
      expect(result.recentConversations[0].lastMessage?.body).toBe(
        'Is it still available?',
      );
      expect(result.recentContracts[0].agreedPrice).toBe(24500000);
    });
  });

  describe('listMyListings', () => {
    it('returns filtered listings for the authenticated agent', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(makeAgentRecord());
      mockPrisma.listing.findMany.mockResolvedValue([
        {
          id: 'lst-2',
          title: 'Kazanchis Penthouse',
          state: ListingState.PENDING_REVIEW,
          sizeM2: decimal(210),
          totalPrice: decimal(18000000),
          images: [],
        },
      ]);
      mockPrisma.listing.count.mockResolvedValue(1);

      const result = await service.listMyListings('usr-1', {
        page: 1,
        limit: 10,
        state: ListingState.PENDING_REVIEW,
        search: 'Kazanchis',
      });

      expect(mockPrisma.listing.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            agentId: 'agt-1',
            deletedAt: null,
            state: ListingState.PENDING_REVIEW,
          }),
        }),
      );
      expect(result.items[0].sizeM2).toBe(210);
    });
  });

  describe('listMyContracts', () => {
    it('returns filtered contracts with numeric agreedPrice', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(makeAgentRecord());
      mockPrisma.contract.findMany.mockResolvedValue([
        {
          id: 'cnt-1',
          type: ContractType.PURCHASE,
          state: ContractState.AWAITING_SIGNATURES,
          agreedPrice: decimal(15000000),
          listing: {
            id: 'lst-1',
            title: 'Bole Apartment',
            city: 'Addis Ababa',
            subCity: 'Bole',
            totalPrice: decimal(15500000),
            currency: 'ETB',
          },
          signatures: [],
        },
      ]);
      mockPrisma.contract.count.mockResolvedValue(1);

      const result = await service.listMyContracts('usr-1', {
        page: 1,
        limit: 10,
        state: ContractState.AWAITING_SIGNATURES,
        type: ContractType.PURCHASE,
      });

      expect(result.items[0].agreedPrice).toBe(15000000);
      expect(result.items[0].listing.totalPrice).toBe(15500000);
    });
  });

  describe('listMyConversations', () => {
    it('returns paginated conversations with lastMessage and messageCount', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(makeAgentRecord());
      mockPrisma.conversation.findMany.mockResolvedValue([
        {
          id: 'conv-1',
          buyerId: 'buyer-1',
          agentId: 'agt-1',
          listing: null,
          messages: [{ id: 'msg-9', body: 'Hello agent' }],
          _count: { messages: 9 },
        },
      ]);
      mockPrisma.conversation.count.mockResolvedValue(1);

      const result = await service.listMyConversations('usr-1', {
        page: 1,
        limit: 10,
      });

      expect(result.items[0].lastMessage?.body).toBe('Hello agent');
      expect(result.items[0].messageCount).toBe(9);
    });
  });
});
