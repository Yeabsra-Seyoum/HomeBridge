import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginatedResult } from '../../common/interfaces';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { PrismaService } from '../../database/prisma.service';
import {
  ContractState,
  ListingState,
  PaymentStatus,
  Prisma,
  Role,
  VerificationState,
} from '../../generated/prisma/client';
import {
  AdminCompaniesQueryDto,
  AuditLogQueryDto,
  VerifyCompanyDto,
} from './dto';

const ADMIN_COMPANY_SELECT = {
  id: true,
  legalName: true,
  registrationNumber: true,
  address: true,
  contactEmail: true,
  contactPhone: true,
  // A MediaAsset id for documents uploaded through /media (open it with
  // GET /media/:id); older registrations may hold a plain reference
  proofDocumentRef: true,
  verificationState: true,
  decisionReason: true,
  decidedAt: true,
  createdAt: true,
  updatedAt: true,
  user: { select: { id: true, fullName: true, email: true, phone: true } },
  adminDecider: { select: { id: true, fullName: true } },
  _count: { select: { agents: true, listings: true } },
} satisfies Prisma.CompanySelect;

export type AdminCompanyView = Prisma.CompanyGetPayload<{
  select: typeof ADMIN_COMPANY_SELECT;
}>;

// Window for users.newLast30Days
const NEW_USER_WINDOW_DAYS = 30;

/** { A: 0, B: 0, ... } for every value of an enum, so charts get every key. */
const zeroCounts = <T extends string>(values: Record<string, T>) =>
  Object.fromEntries(Object.values(values).map((v) => [v, 0])) as Record<
    T,
    number
  >;

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------------
  // Company verification
  // ---------------------------------------------------------------------

  /** Review queue: oldest (re)submission first. */
  async listCompanies(
    query: AdminCompaniesQueryDto,
  ): Promise<PaginatedResult<AdminCompanyView>> {
    const {
      page = 1,
      limit = 10,
      verificationState = VerificationState.PENDING,
      search,
    } = query;

    const where: Prisma.CompanyWhereInput = {
      verificationState,
      user: { deletedAt: null },
      ...(search && {
        OR: [
          { legalName: { contains: search, mode: 'insensitive' } },
          { registrationNumber: { contains: search, mode: 'insensitive' } },
          { contactEmail: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.company.findMany({
        where,
        select: ADMIN_COMPANY_SELECT,
        orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.company.count({ where }),
    ]);

    return createPaginatedResponse(items, total, page, limit);
  }

  /**
   * Approves or rejects a company. Any change of decision is allowed
   * (including revoking an approval); repeating the current one is not.
   */
  async verifyCompany(
    id: string,
    dto: VerifyCompanyDto,
    adminId: string,
  ): Promise<AdminCompanyView> {
    const company = await this.prisma.company.findFirst({
      where: { id, user: { deletedAt: null } },
      select: { verificationState: true },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    // A decision is final: no resubmission (OQ-04) and no revoking
    const previous = company.verificationState;
    if (previous !== VerificationState.PENDING) {
      throw new ConflictException(
        `This company has already been decided (${previous})`,
      );
    }

    const reason = dto.reason?.trim() || null;
    if (dto.state === VerificationState.REJECTED && !reason) {
      throw new BadRequestException('A reason is required to reject');
    }

    const action =
      dto.state === VerificationState.APPROVED
        ? 'COMPANY_APPROVED'
        : 'COMPANY_REJECTED';

    return this.prisma.$transaction(async (tx) => {
      // Guarded on the state we read, so two admins can't both decide
      const { count } = await tx.company.updateMany({
        where: { id, verificationState: previous },
        data: {
          verificationState: dto.state,
          decisionReason: reason,
          decidedBy: adminId,
          decidedAt: new Date(),
        },
      });
      if (count === 0) {
        throw new ConflictException('This company was just updated');
      }

      await tx.auditLog.create({
        data: {
          entityType: 'Company',
          entityId: id,
          action,
          actorId: adminId,
          previousStatus: previous,
          newStatus: dto.state,
          reason,
        },
      });

      return tx.company.findUniqueOrThrow({
        where: { id },
        select: ADMIN_COMPANY_SELECT,
      });
    });
  }

  // ---------------------------------------------------------------------
  // Audit trail (read-only: nothing in the API edits or deletes entries)
  // ---------------------------------------------------------------------

  async getAuditLogs(query: AuditLogQueryDto) {
    const {
      page = 1,
      limit = 10,
      entityType,
      entityId,
      actorId,
      action,
      fromDate,
      toDate,
    } = query;

    if (fromDate && toDate && fromDate > toDate) {
      throw new BadRequestException('fromDate must be before toDate');
    }

    const where: Prisma.AuditLogWhereInput = {
      ...(entityType && {
        entityType: { equals: entityType, mode: 'insensitive' },
      }),
      ...(entityId && { entityId }),
      ...(actorId && { actorId }),
      ...(action && { action: { equals: action, mode: 'insensitive' } }),
      ...((fromDate || toDate) && {
        occurredAt: { gte: fromDate, lte: toDate },
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        include: {
          actor: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
        orderBy: [{ occurredAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return createPaginatedResponse(items, total, page, limit);
  }

  // ---------------------------------------------------------------------
  // Dashboard metrics
  // ---------------------------------------------------------------------

  async getMetrics() {
    const since = new Date(
      Date.now() - NEW_USER_WINDOW_DAYS * 24 * 60 * 60 * 1000,
    );

    const [
      usersByRole,
      deactivatedUsers,
      newUsers,
      companiesByState,
      agentsByState,
      listingsByState,
      archivedListings,
      contractsByState,
      paymentsByStatus,
    ] = await Promise.all([
      this.prisma.user.groupBy({
        by: ['role'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.user.count({ where: { deletedAt: { not: null } } }),
      this.prisma.user.count({
        where: { deletedAt: null, createdAt: { gte: since } },
      }),
      this.prisma.company.groupBy({
        by: ['verificationState'],
        _count: { _all: true },
      }),
      this.prisma.agent.groupBy({
        by: ['verificationState'],
        _count: { _all: true },
      }),
      this.prisma.listing.groupBy({
        by: ['state'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.listing.count({ where: { deletedAt: { not: null } } }),
      this.prisma.contract.groupBy({
        by: ['state'],
        _count: { _all: true },
      }),
      this.prisma.payment.groupBy({
        by: ['status', 'currency'],
        _count: { _all: true },
        _sum: { amount: true },
      }),
    ]);

    const tally = <T extends string>(
      values: Record<string, T>,
      rows: { key: T; count: number }[],
    ) => {
      const counts = zeroCounts(values);
      for (const row of rows) counts[row.key] = row.count;
      const total = rows.reduce((sum, row) => sum + row.count, 0);
      return { total, counts };
    };

    const users = tally(
      Role,
      usersByRole.map((r) => ({ key: r.role, count: r._count._all })),
    );
    const companies = tally(
      VerificationState,
      companiesByState.map((r) => ({
        key: r.verificationState,
        count: r._count._all,
      })),
    );
    const agents = tally(
      VerificationState,
      agentsByState.map((r) => ({
        key: r.verificationState,
        count: r._count._all,
      })),
    );
    const listings = tally(
      ListingState,
      listingsByState.map((r) => ({ key: r.state, count: r._count._all })),
    );
    const contracts = tally(
      ContractState,
      contractsByState.map((r) => ({ key: r.state, count: r._count._all })),
    );

    // Amounts are kept per currency; adding ETB to USD would be meaningless
    const byStatus = Object.fromEntries(
      Object.values(PaymentStatus).map((status) => [
        status,
        { count: 0, amountByCurrency: {} as Record<string, number> },
      ]),
    ) as Record<
      PaymentStatus,
      { count: number; amountByCurrency: Record<string, number> }
    >;
    const settledVolume: Record<string, number> = {};
    const SETTLED: PaymentStatus[] = [
      PaymentStatus.PAID,
      PaymentStatus.VERIFIED,
    ];

    for (const row of paymentsByStatus) {
      const amount = row._sum.amount?.toNumber() ?? 0;
      const entry = byStatus[row.status];
      entry.count += row._count._all;
      entry.amountByCurrency[row.currency] =
        (entry.amountByCurrency[row.currency] ?? 0) + amount;
      if (SETTLED.includes(row.status)) {
        settledVolume[row.currency] =
          (settledVolume[row.currency] ?? 0) + amount;
      }
    }

    return {
      generatedAt: new Date(),
      users: {
        total: users.total,
        byRole: users.counts,
        deactivated: deactivatedUsers,
        newLast30Days: newUsers,
      },
      companies: {
        total: companies.total,
        byVerificationState: companies.counts,
      },
      agents: {
        total: agents.total,
        byVerificationState: agents.counts,
      },
      listings: {
        total: listings.total,
        byState: listings.counts,
        archived: archivedListings,
      },
      contracts: { total: contracts.total, byState: contracts.counts },
      transactions: {
        total: paymentsByStatus.reduce((sum, r) => sum + r._count._all, 0),
        byStatus,
        settledVolume,
      },
    };
  }
}
