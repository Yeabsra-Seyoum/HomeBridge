import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginatedResult } from '../../common/interfaces';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { PrismaService } from '../../database/prisma.service';
import { Prisma, VerificationState } from '../../generated/prisma/client';
import {
  ListCompaniesQueryDto,
  ListCompanyAgentsQueryDto,
  ListCompanyListingsQueryDto,
  UpdateAgentStatusDto,
} from './dto';
import { PUBLISHED_LISTING_WHERE } from '../listings/published-listing';

const PUBLIC_COMPANY_SELECT = {
  id: true,
  legalName: true,
  address: true,
  contactEmail: true,
  contactPhone: true,
  verificationState: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CompanySelect;

const SAFE_AGENT_USER_SELECT = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

const COMPANY_AGENT_SELECT = {
  id: true,
  userId: true,
  companyId: true,
  verificationState: true,
  decisionReason: true,
  decidedAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: SAFE_AGENT_USER_SELECT,
  },
} satisfies Prisma.AgentSelect;

export interface PublicCompanyProfile {
  id: string;
  legalName: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  verificationState: VerificationState;
  createdAt: Date;
  updatedAt: Date;
  activeListingsCount: number;
  approvedAgentsCount?: number;
}

export interface CompanyTeamStats {
  totalAgents: number;
  pendingAgents: number;
  approvedAgents: number;
  rejectedAgents: number;
}

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublicCompanies(
    query: ListCompaniesQueryDto,
  ): Promise<PaginatedResult<PublicCompanyProfile>> {
    const {
      page = 1,
      limit = 10,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const where: Prisma.CompanyWhereInput = {
      verificationState: VerificationState.APPROVED,
      user: { deletedAt: null },
      ...(search && {
        OR: [
          { legalName: { contains: search, mode: 'insensitive' } },
          { address: { contains: search, mode: 'insensitive' } },
          { contactEmail: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [companies, total] = await this.prisma.$transaction([
      this.prisma.company.findMany({
        where,
        select: {
          ...PUBLIC_COMPANY_SELECT,
          _count: {
            select: {
              listings: { where: PUBLISHED_LISTING_WHERE },
            },
          },
        },
        orderBy: { [sortBy]: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.company.count({ where }),
    ]);

    const items = companies.map(({ _count, ...company }) => ({
      ...company,
      activeListingsCount: _count.listings,
    }));

    return createPaginatedResponse(items, total, page, limit);
  }

  async getPublicCompanyProfile(id: string): Promise<PublicCompanyProfile> {
    const company = await this.prisma.company.findFirst({
      where: {
        id,
        verificationState: VerificationState.APPROVED,
        user: { deletedAt: null },
      },
      select: {
        ...PUBLIC_COMPANY_SELECT,
        _count: {
          select: {
            listings: { where: PUBLISHED_LISTING_WHERE },
            agents: {
              where: {
                verificationState: VerificationState.APPROVED,
                user: { deletedAt: null },
              },
            },
          },
        },
      },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const { _count, ...profile } = company;
    return {
      ...profile,
      activeListingsCount: _count.listings,
      approvedAgentsCount: _count.agents,
    };
  }

  async listCompanyApprovedListings(
    companyId: string,
    query: ListCompanyListingsQueryDto,
  ) {
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        verificationState: VerificationState.APPROVED,
        user: { deletedAt: null },
      },
      select: { id: true },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const where: Prisma.ListingWhereInput = {
      ...PUBLISHED_LISTING_WHERE,
      companyId,
    };

    const [listings, total] = await this.prisma.$transaction([
      this.prisma.listing.findMany({
        where,
        include: {
          images: {
            orderBy: { position: 'asc' },
            select: { id: true, fileRef: true, position: true },
          },
          agent: {
            select: {
              id: true,
              verificationState: true,
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
        },
        orderBy: { [sortBy]: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.listing.count({ where }),
    ]);

    const items = listings.map((listing) => ({
      ...listing,
      sizeM2: listing.sizeM2.toNumber(),
      totalPrice: listing.totalPrice.toNumber(),
    }));

    return createPaginatedResponse(items, total, page, limit);
  }

  async getMyCompany(userId: string) {
    const company = await this.findCompanyByOwner(userId);

    const [groupedAgents, activeListingsCount] = await Promise.all([
      this.prisma.agent.groupBy({
        by: ['verificationState'],
        where: {
          companyId: company.id,
          user: { deletedAt: null },
        },
        _count: { _all: true },
      }),
      this.prisma.listing.count({
        where: {
          ...PUBLISHED_LISTING_WHERE,
          companyId: company.id,
        },
      }),
    ]);

    const teamStats: CompanyTeamStats = {
      totalAgents: 0,
      pendingAgents: 0,
      approvedAgents: 0,
      rejectedAgents: 0,
    };

    for (const group of groupedAgents) {
      const count = group._count._all;
      teamStats.totalAgents += count;
      if (group.verificationState === VerificationState.PENDING) {
        teamStats.pendingAgents = count;
      } else if (group.verificationState === VerificationState.APPROVED) {
        teamStats.approvedAgents = count;
      } else if (group.verificationState === VerificationState.REJECTED) {
        teamStats.rejectedAgents = count;
      }
    }

    return {
      ...company,
      teamStats,
      activeListingsCount,
    };
  }

  async listMyAgents(userId: string, query: ListCompanyAgentsQueryDto) {
    const company = await this.findCompanyByOwner(userId);

    const {
      page = 1,
      limit = 10,
      verificationState,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const where: Prisma.AgentWhereInput = {
      companyId: company.id,
      ...(verificationState && { verificationState }),
      user: {
        deletedAt: null,
        ...(search && {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search } },
          ],
        }),
      },
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.agent.findMany({
        where,
        select: COMPANY_AGENT_SELECT,
        orderBy: { [sortBy]: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.agent.count({ where }),
    ]);

    return createPaginatedResponse(items, total, page, limit);
  }

  async updateAgentStatus(
    userId: string,
    agentId: string,
    dto: UpdateAgentStatusDto,
  ) {
    const company = await this.findCompanyByOwner(userId);

    if (company.verificationState !== VerificationState.APPROVED) {
      throw new ForbiddenException(
        'Your company must be verified before it can decide on agents',
      );
    }

    const agent = await this.prisma.agent.findFirst({
      where: {
        id: agentId,
        user: { deletedAt: null },
      },
      select: {
        id: true,
        companyId: true,
        verificationState: true,
      },
    });

    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    if (agent.companyId !== company.id) {
      throw new ForbiddenException(
        'You can only manage agents belonging to your own company',
      );
    }

    // A decision is final: an approved agent can't be revoked (OQ-09)
    if (agent.verificationState !== VerificationState.PENDING) {
      throw new ConflictException(
        `This agent has already been decided (${agent.verificationState})`,
      );
    }

    const decisionReason = dto.reason?.trim() || null;
    if (dto.status === VerificationState.REJECTED && !decisionReason) {
      throw new BadRequestException('A reason is required to reject');
    }
    const decidedAt = new Date();
    const action =
      dto.status === VerificationState.APPROVED
        ? 'AGENT_APPROVED'
        : 'AGENT_REJECTED';

    return this.prisma.$transaction(async (tx) => {
      // Guarded on PENDING, so two requests can't both decide
      const { count } = await tx.agent.updateMany({
        where: { id: agent.id, verificationState: VerificationState.PENDING },
        data: {
          verificationState: dto.status,
          decisionReason,
          decidedAt,
        },
      });
      if (count === 0) {
        throw new ConflictException('This agent was just decided');
      }

      await tx.auditLog.create({
        data: {
          entityType: 'Agent',
          entityId: agent.id,
          action,
          previousStatus: agent.verificationState,
          newStatus: dto.status,
          actorId: userId,
          reason: decisionReason,
        },
      });

      return tx.agent.findUniqueOrThrow({
        where: { id: agent.id },
        select: COMPANY_AGENT_SELECT,
      });
    });
  }

  private async findCompanyByOwner(userId: string) {
    const company = await this.prisma.company.findFirst({
      where: {
        userId,
        user: { deletedAt: null },
      },
      select: {
        id: true,
        userId: true,
        legalName: true,
        registrationNumber: true,
        address: true,
        contactEmail: true,
        contactPhone: true,
        proofDocumentRef: true,
        verificationState: true,
        decisionReason: true,
        decidedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!company) {
      throw new NotFoundException('Company profile not found');
    }

    return company;
  }
}
