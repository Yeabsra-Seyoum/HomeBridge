import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData, PaginatedResult } from '../../common/interfaces';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { PrismaService } from '../../database/prisma.service';
import {
  ContractState,
  ListingState,
  PaymentStatus,
  Prisma,
} from '../../generated/prisma/client';
import {
  InitializePaymentDto,
  ListPaymentsQueryDto,
  PaymentWebhookDto,
} from './dto';

const PAYMENT_INCLUDE = {
  buyer: {
    select: {
      id: true,
      fullName: true,
      email: true,
    },
  },
  company: {
    select: {
      id: true,
      legalName: true,
    },
  },
  contract: {
    select: {
      id: true,
      type: true,
      state: true,
    },
  },
  listing: {
    select: {
      id: true,
      title: true,
      city: true,
      subCity: true,
    },
  },
} satisfies Prisma.PaymentInclude;

type PaymentWithRelations = Prisma.PaymentGetPayload<{
  include: typeof PAYMENT_INCLUDE;
}>;

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async initialize(dto: InitializePaymentDto, user: ActiveUserData) {
    if (!dto.contractId && !dto.listingId) {
      throw new BadRequestException(
        'Either contractId or listingId must be provided',
      );
    }

    let companyId: string;
    let resolvedListingId: string | null = dto.listingId ?? null;

    if (dto.contractId) {
      const contract = await this.prisma.contract.findUnique({
        where: { id: dto.contractId },
        select: {
          id: true,
          buyerId: true,
          companyId: true,
          listingId: true,
          state: true,
          listing: { select: { companyId: true } },
        },
      });

      if (!contract) {
        throw new NotFoundException('Contract not found');
      }
      if (contract.buyerId !== user.id) {
        throw new ForbiddenException(
          'You can only initialize payments for your own contracts',
        );
      }
      if (contract.state === ContractState.DRAFT) {
        throw new BadRequestException(
          'Cannot initialize payment for a draft contract',
        );
      }
      if (dto.listingId && dto.listingId !== contract.listingId) {
        throw new BadRequestException(
          'listingId does not match the specified contract',
        );
      }

      companyId = contract.companyId ?? contract.listing.companyId;
      resolvedListingId = contract.listingId;
    } else {
      const listing = await this.prisma.listing.findFirst({
        where: {
          id: dto.listingId!,
          deletedAt: null,
          state: ListingState.APPROVED,
        },
        select: {
          id: true,
          companyId: true,
        },
      });

      if (!listing) {
        throw new NotFoundException('Approved listing not found');
      }

      companyId = listing.companyId;
      resolvedListingId = listing.id;
    }

    const payment = await this.prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          buyerId: user.id,
          companyId,
          contractId: dto.contractId ?? null,
          listingId: resolvedListingId,
          amount: dto.amount,
          currency: dto.currency ?? 'ETB',
          status: PaymentStatus.PENDING,
        },
        include: PAYMENT_INCLUDE,
      });

      await tx.auditLog.create({
        data: {
          entityType: 'Payment',
          entityId: created.id,
          action: 'PAYMENT_INITIALIZED',
          newStatus: PaymentStatus.PENDING,
          actorId: user.id,
        },
      });

      return created;
    });

    const paymentReference = `HB-${payment.id.slice(0, 8).toUpperCase()}`;

    return {
      ...this.toResponse(payment),
      paymentReference,
      checkoutUrl: `/payments/checkout/${payment.id}`,
    };
  }

  async findAll(
    query: ListPaymentsQueryDto,
    user: ActiveUserData,
  ): Promise<PaginatedResult<ReturnType<PaymentsService['toResponse']>>> {
    const {
      page = 1,
      limit = 10,
      status,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const scopeWhere = await this.buildScopeFilter(user);
    const where: Prisma.PaymentWhereInput = {
      ...scopeWhere,
      ...(status && { status }),
    };

    const [payments, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        include: PAYMENT_INCLUDE,
        orderBy: { [sortBy]: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.payment.count({ where }),
    ]);

    return createPaginatedResponse(
      payments.map((payment) => this.toResponse(payment)),
      total,
      page,
      limit,
    );
  }

  async handleWebhook(
    dto: PaymentWebhookDto,
    signatureHeader: string | undefined,
    rawBody?: Buffer,
  ) {
    this.verifyWebhookSignature(dto, signatureHeader, rawBody);

    const payment = await this.prisma.payment.findUnique({
      where: { id: dto.paymentId },
      include: PAYMENT_INCLUDE,
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status === dto.status) {
      return {
        ...this.toResponse(payment),
        idempotent: true,
      };
    }

    if (payment.status === PaymentStatus.VERIFIED) {
      throw new BadRequestException(
        'Verified payments cannot transition to another status',
      );
    }

    if (
      payment.status === PaymentStatus.FAILED &&
      dto.status === PaymentStatus.VERIFIED
    ) {
      throw new BadRequestException(
        'Failed payments must transition to PAID before verification',
      );
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: dto.status },
        include: PAYMENT_INCLUDE,
      }),
      this.prisma.auditLog.create({
        data: {
          entityType: 'Payment',
          entityId: payment.id,
          action: `PAYMENT_WEBHOOK_${dto.status}`,
          previousStatus: payment.status,
          newStatus: dto.status,
          reason:
            [dto.gatewayRef, dto.reason].filter(Boolean).join(' - ') || null,
        },
      }),
    ]);

    return this.toResponse(updated);
  }

  async verifyManually(id: string, actorId: string, reason?: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: PAYMENT_INCLUDE,
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status === PaymentStatus.VERIFIED) {
      return this.toResponse(payment);
    }

    if (payment.status === PaymentStatus.FAILED) {
      throw new BadRequestException('Failed payments cannot be verified');
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.VERIFIED },
        include: PAYMENT_INCLUDE,
      }),
      this.prisma.auditLog.create({
        data: {
          entityType: 'Payment',
          entityId: payment.id,
          action: 'PAYMENT_MANUALLY_VERIFIED',
          previousStatus: payment.status,
          newStatus: PaymentStatus.VERIFIED,
          actorId,
          reason: reason?.trim() || null,
        },
      }),
    ]);

    return this.toResponse(updated);
  }

  private verifyWebhookSignature(
    dto: PaymentWebhookDto,
    signatureHeader: string | undefined,
    rawBody?: Buffer,
  ): void {
    const secret =
      process.env.PAYMENT_WEBHOOK_SECRET ||
      (process.env.NODE_ENV === 'production'
        ? ''
        : 'dev-payment-webhook-secret');

    if (!secret) {
      throw new UnauthorizedException('Webhook signature secret is missing');
    }

    if (!signatureHeader || typeof signatureHeader !== 'string') {
      throw new UnauthorizedException('Missing webhook signature header');
    }

    const receivedHex = signatureHeader
      .trim()
      .replace(/^sha256=/i, '')
      .toLowerCase();
    const payload = rawBody ?? Buffer.from(JSON.stringify(dto), 'utf8');
    const expectedHex = createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    const receivedBuf = Buffer.from(receivedHex, 'utf8');
    const expectedBuf = Buffer.from(expectedHex, 'utf8');

    if (
      receivedBuf.length !== expectedBuf.length ||
      !timingSafeEqual(receivedBuf, expectedBuf)
    ) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
  }

  private async buildScopeFilter(
    user: ActiveUserData,
  ): Promise<Prisma.PaymentWhereInput> {
    if (user.role === Role.ADMIN) {
      return {};
    }

    if (user.role === Role.BUYER) {
      return { buyerId: user.id };
    }

    if (user.role === Role.COMPANY) {
      const company = await this.prisma.company.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      return { companyId: company?.id ?? '__none__' };
    }

    if (user.role === Role.AGENT) {
      const agent = await this.prisma.agent.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      if (!agent) {
        return { id: '__none__' };
      }
      return {
        OR: [
          { contract: { agentId: agent.id } },
          { listing: { agentId: agent.id } },
        ],
      };
    }

    throw new ForbiddenException('Unsupported role');
  }

  private toResponse(payment: PaymentWithRelations) {
    return {
      id: payment.id,
      buyerId: payment.buyerId,
      companyId: payment.companyId,
      contractId: payment.contractId,
      listingId: payment.listingId,
      amount: payment.amount.toNumber(),
      currency: payment.currency,
      status: payment.status,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
      buyer: payment.buyer,
      company: payment.company,
      contract: payment.contract,
      listing: payment.listing,
    };
  }
}
