import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { PrismaService } from '../../database/prisma.service';
import {
  ContractState,
  ListingState,
  Prisma,
  VerificationState,
} from '../../generated/prisma/client';
import {
  ListAgentListingsQueryDto,
  ListAgentsQueryDto,
  ListMyAgentContractsQueryDto,
  ListMyAgentListingsQueryDto,
} from './dto';

const SAFE_AGENT_USER_SELECT = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
} satisfies Prisma.UserSelect;

const PUBLIC_AGENT_COMPANY_SELECT = {
  id: true,
  legalName: true,
  address: true,
  contactEmail: true,
  contactPhone: true,
  verificationState: true,
} satisfies Prisma.CompanySelect;

const AGENT_PROFILE_SELECT = {
  id: true,
  userId: true,
  companyId: true,
  verificationState: true,
  decisionReason: true,
  decidedAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      ...SAFE_AGENT_USER_SELECT,
      createdAt: true,
    },
  },
  company: {
    select: PUBLIC_AGENT_COMPANY_SELECT,
  },
} satisfies Prisma.AgentSelect;

const AGENT_LISTING_INCLUDE = {
  images: {
    orderBy: { position: 'asc' },
  },
  company: {
    select: {
      id: true,
      legalName: true,
      verificationState: true,
    },
  },
} satisfies Prisma.ListingInclude;

export interface PublicAgentProfile {
  id: string;
  userId: string;
  companyId: string;
  verificationState: VerificationState;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
  company: {
    id: string;
    legalName: string;
    address: string;
    contactEmail: string;
    contactPhone: string;
    verificationState: VerificationState;
  };
  activeListingsCount: number;
}

export interface AgentListingsStats {
  total: number;
  draft: number;
  pendingReview: number;
  approved: number;
  rejected: number;
}

export interface AgentContractsStats {
  total: number;
  draft: number;
  awaitingSignatures: number;
  signed: number;
}

@Injectable()
export class AgentsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublicAgents(
    query: ListAgentsQueryDto,
  ): Promise<PaginatedResult<PublicAgentProfile>> {
    const {
      page = 1,
      limit = 10,
      companyId,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const direction = sortOrder === 'ASC' ? 'asc' : 'desc';

    const where: Prisma.AgentWhereInput = {
      verificationState: VerificationState.APPROVED,
      ...(companyId && { companyId }),
      user: {
        deletedAt: null,
      },
      company: {
        verificationState: VerificationState.APPROVED,
        user: { deletedAt: null },
      },
      ...(search && {
        OR: [
          { user: { fullName: { contains: search, mode: 'insensitive' } } },
          { user: { email: { contains: search, mode: 'insensitive' } } },
          {
            company: {
              legalName: { contains: search, mode: 'insensitive' },
            },
          },
        ],
      }),
    };

    const orderBy: Prisma.AgentOrderByWithRelationInput =
      sortBy === 'fullName'
        ? { user: { fullName: direction } }
        : { [sortBy]: direction };

    const [agents, total] = await this.prisma.$transaction([
      this.prisma.agent.findMany({
        where,
        select: {
          id: true,
          userId: true,
          companyId: true,
          verificationState: true,
          createdAt: true,
          updatedAt: true,
          user: { select: SAFE_AGENT_USER_SELECT },
          company: { select: PUBLIC_AGENT_COMPANY_SELECT },
          _count: {
            select: {
              listings: {
                where: {
                  state: ListingState.APPROVED,
                  deletedAt: null,
                },
              },
            },
          },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.agent.count({ where }),
    ]);

    const items = agents.map(({ _count, ...agent }) => ({
      ...agent,
      activeListingsCount: _count.listings,
    }));

    return createPaginatedResponse(items, total, page, limit);
  }

  async getPublicAgentProfile(id: string): Promise<PublicAgentProfile> {
    const agent = await this.prisma.agent.findFirst({
      where: {
        id,
        verificationState: VerificationState.APPROVED,
        user: { deletedAt: null },
        company: {
          verificationState: VerificationState.APPROVED,
          user: { deletedAt: null },
        },
      },
      select: {
        id: true,
        userId: true,
        companyId: true,
        verificationState: true,
        createdAt: true,
        updatedAt: true,
        user: { select: SAFE_AGENT_USER_SELECT },
        company: { select: PUBLIC_AGENT_COMPANY_SELECT },
        _count: {
          select: {
            listings: {
              where: {
                state: ListingState.APPROVED,
                deletedAt: null,
              },
            },
          },
        },
      },
    });

    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    const { _count, ...profile } = agent;
    return {
      ...profile,
      activeListingsCount: _count.listings,
    };
  }

  async listAgentApprovedListings(
    agentId: string,
    query: ListAgentListingsQueryDto,
  ) {
    const agent = await this.prisma.agent.findFirst({
      where: {
        id: agentId,
        verificationState: VerificationState.APPROVED,
        user: { deletedAt: null },
        company: {
          verificationState: VerificationState.APPROVED,
          user: { deletedAt: null },
        },
      },
      select: { id: true },
    });

    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const where: Prisma.ListingWhereInput = {
      agentId,
      state: ListingState.APPROVED,
      deletedAt: null,
    };

    const [listings, total] = await this.prisma.$transaction([
      this.prisma.listing.findMany({
        where,
        include: AGENT_LISTING_INCLUDE,
        orderBy: { [sortBy]: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.listing.count({ where }),
    ]);

    const items = listings.map((listing) => this.serializeListing(listing));
    return createPaginatedResponse(items, total, page, limit);
  }

  async getMyAgent(userId: string) {
    const agent = await this.findAgentByUserId(userId);
    const stats = await this.getAgentStats(agent.id);

    return {
      ...agent,
      ...stats,
    };
  }

  async getMyDashboard(userId: string) {
    const agent = await this.findAgentByUserId(userId);
    const [stats, recentListings, recentConversations, recentContracts] =
      await Promise.all([
        this.getAgentStats(agent.id),
        this.prisma.listing.findMany({
          where: { agentId: agent.id, deletedAt: null },
          include: AGENT_LISTING_INCLUDE,
          orderBy: { updatedAt: 'desc' },
          take: 5,
        }),
        this.prisma.conversation.findMany({
          where: { agentId: agent.id },
          include: {
            buyer: { select: SAFE_AGENT_USER_SELECT },
            listing: {
              select: {
                id: true,
                title: true,
                city: true,
                subCity: true,
                totalPrice: true,
                currency: true,
              },
            },
            messages: {
              orderBy: { sentAt: 'desc' },
              take: 1,
            },
          },
          orderBy: { updatedAt: 'desc' },
          take: 5,
        }),
        this.prisma.contract.findMany({
          where: { agentId: agent.id },
          include: {
            buyer: { select: SAFE_AGENT_USER_SELECT },
            listing: {
              select: {
                id: true,
                title: true,
                city: true,
                subCity: true,
              },
            },
          },
          orderBy: { updatedAt: 'desc' },
          take: 5,
        }),
      ]);

    return {
      profile: agent,
      ...stats,
      recentListings: recentListings.map((l) => this.serializeListing(l)),
      recentConversations: recentConversations.map(
        ({ messages, listing, ...conv }) => ({
          ...conv,
          listing: listing
            ? { ...listing, totalPrice: listing.totalPrice.toNumber() }
            : null,
          lastMessage: messages[0] ?? null,
        }),
      ),
      recentContracts: recentContracts.map((c) => ({
        ...c,
        agreedPrice: c.agreedPrice.toNumber(),
      })),
    };
  }

  async listMyListings(userId: string, query: ListMyAgentListingsQueryDto) {
    const agent = await this.findAgentByUserId(userId);
    const {
      page = 1,
      limit = 10,
      state,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const where: Prisma.ListingWhereInput = {
      agentId: agent.id,
      deletedAt: null,
      ...(state && { state }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { city: { contains: search, mode: 'insensitive' } },
          { subCity: { contains: search, mode: 'insensitive' } },
          { areaOrAddress: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [listings, total] = await this.prisma.$transaction([
      this.prisma.listing.findMany({
        where,
        include: AGENT_LISTING_INCLUDE,
        orderBy: { [sortBy]: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.listing.count({ where }),
    ]);

    const items = listings.map((listing) => this.serializeListing(listing));
    return createPaginatedResponse(items, total, page, limit);
  }

  async listMyContracts(userId: string, query: ListMyAgentContractsQueryDto) {
    const agent = await this.findAgentByUserId(userId);
    const {
      page = 1,
      limit = 10,
      state,
      type,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const where: Prisma.ContractWhereInput = {
      agentId: agent.id,
      ...(state && { state }),
      ...(type && { type }),
    };

    const [contracts, total] = await this.prisma.$transaction([
      this.prisma.contract.findMany({
        where,
        include: {
          buyer: { select: SAFE_AGENT_USER_SELECT },
          listing: {
            select: {
              id: true,
              title: true,
              city: true,
              subCity: true,
              totalPrice: true,
              currency: true,
            },
          },
          company: {
            select: {
              id: true,
              legalName: true,
            },
          },
          signatures: {
            select: {
              id: true,
              signerId: true,
              signedAt: true,
            },
          },
        },
        orderBy: { [sortBy]: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.contract.count({ where }),
    ]);

    const items = contracts.map(({ listing, agreedPrice, ...contract }) => ({
      ...contract,
      agreedPrice: agreedPrice.toNumber(),
      listing: {
        ...listing,
        totalPrice: listing.totalPrice.toNumber(),
      },
    }));

    return createPaginatedResponse(items, total, page, limit);
  }

  async listMyConversations(userId: string, query: PaginationQueryDto) {
    const agent = await this.findAgentByUserId(userId);
    const { page = 1, limit = 10 } = query;

    const where: Prisma.ConversationWhereInput = {
      agentId: agent.id,
    };

    const [conversations, total] = await this.prisma.$transaction([
      this.prisma.conversation.findMany({
        where,
        include: {
          buyer: { select: SAFE_AGENT_USER_SELECT },
          listing: {
            select: {
              id: true,
              title: true,
              city: true,
              subCity: true,
              totalPrice: true,
              currency: true,
            },
          },
          messages: {
            orderBy: { sentAt: 'desc' },
            take: 1,
          },
          _count: {
            select: { messages: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.conversation.count({ where }),
    ]);

    const items = conversations.map(
      ({ messages, listing, _count, ...conversation }) => ({
        ...conversation,
        listing: listing
          ? {
              ...listing,
              totalPrice: listing.totalPrice.toNumber(),
            }
          : null,
        lastMessage: messages[0] ?? null,
        messageCount: _count.messages,
      }),
    );

    return createPaginatedResponse(items, total, page, limit);
  }

  private async findAgentByUserId(userId: string) {
    const agent = await this.prisma.agent.findFirst({
      where: {
        userId,
        user: { deletedAt: null },
      },
      select: AGENT_PROFILE_SELECT,
    });

    if (!agent) {
      throw new NotFoundException('Agent profile not found');
    }

    return agent;
  }

  private async getAgentStats(agentId: string) {
    const [groupedListings, groupedContracts, activeConversationsCount] =
      await Promise.all([
        this.prisma.listing.groupBy({
          by: ['state'],
          where: {
            agentId,
            deletedAt: null,
          },
          _count: { _all: true },
        }),
        this.prisma.contract.groupBy({
          by: ['state'],
          where: { agentId },
          _count: { _all: true },
        }),
        this.prisma.conversation.count({
          where: { agentId },
        }),
      ]);

    const listingsStats: AgentListingsStats = {
      total: 0,
      draft: 0,
      pendingReview: 0,
      approved: 0,
      rejected: 0,
    };

    for (const group of groupedListings) {
      const count = group._count._all;
      listingsStats.total += count;
      if (group.state === ListingState.DRAFT) {
        listingsStats.draft = count;
      } else if (group.state === ListingState.PENDING_REVIEW) {
        listingsStats.pendingReview = count;
      } else if (group.state === ListingState.APPROVED) {
        listingsStats.approved = count;
      } else if (group.state === ListingState.REJECTED) {
        listingsStats.rejected = count;
      }
    }

    const contractsStats: AgentContractsStats = {
      total: 0,
      draft: 0,
      awaitingSignatures: 0,
      signed: 0,
    };

    for (const group of groupedContracts) {
      const count = group._count._all;
      contractsStats.total += count;
      if (group.state === ContractState.DRAFT) {
        contractsStats.draft = count;
      } else if (group.state === ContractState.AWAITING_SIGNATURES) {
        contractsStats.awaitingSignatures = count;
      } else if (group.state === ContractState.SIGNED) {
        contractsStats.signed = count;
      }
    }

    return {
      listingsStats,
      contractsStats,
      activeConversationsCount,
    };
  }

  private serializeListing<
    T extends { sizeM2: Prisma.Decimal; totalPrice: Prisma.Decimal },
  >(listing: T) {
    return {
      ...listing,
      sizeM2: listing.sizeM2.toNumber(),
      totalPrice: listing.totalPrice.toNumber(),
    };
  }
}
