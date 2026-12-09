import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData, PaginatedResult } from '../../common/interfaces';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { PrismaService } from '../../database/prisma.service';
import {
  ContractState,
  ListingState,
  Prisma,
} from '../../generated/prisma/client';
import { ContractPdfService } from './contract-pdf.service';
import {
  CreateContractDto,
  ListContractsQueryDto,
  SignContractDto,
  UpdateContractDto,
} from './dto';

const CONTRACT_INCLUDE = {
  listing: {
    select: {
      id: true,
      title: true,
      propertyType: true,
      city: true,
      subCity: true,
      areaOrAddress: true,
      sizeM2: true,
      totalPrice: true,
      currency: true,
      state: true,
    },
  },
  buyer: {
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
    },
  },
  agent: {
    select: {
      id: true,
      userId: true,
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
  company: {
    select: {
      id: true,
      userId: true,
      legalName: true,
      registrationNumber: true,
      address: true,
      contactEmail: true,
      contactPhone: true,
    },
  },
  signatures: {
    orderBy: { signedAt: 'asc' },
    include: {
      signer: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },
    },
  },
} satisfies Prisma.ContractInclude;

type ContractWithRelations = Prisma.ContractGetPayload<{
  include: typeof CONTRACT_INCLUDE;
}>;

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contractPdfService: ContractPdfService,
  ) {}

  async create(dto: CreateContractDto, user: ActiveUserData) {
    const listing = await this.prisma.listing.findFirst({
      where: {
        id: dto.listingId,
        deletedAt: null,
        state: ListingState.APPROVED,
      },
      select: {
        id: true,
        agentId: true,
        companyId: true,
      },
    });

    if (!listing) {
      throw new NotFoundException('Approved listing not found');
    }

    await this.assertCanDraftForListing(listing, user);

    const buyer = await this.prisma.user.findFirst({
      where: {
        id: dto.buyerId,
        deletedAt: null,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!buyer) {
      throw new NotFoundException('Buyer account not found');
    }

    if (buyer.role !== Role.BUYER) {
      throw new BadRequestException('Contract buyerId must belong to a BUYER');
    }

    const contract = await this.prisma.$transaction(async (tx) => {
      const created = await tx.contract.create({
        data: {
          type: dto.type,
          listingId: listing.id,
          buyerId: buyer.id,
          agentId: listing.agentId,
          companyId: listing.companyId,
          agreedPrice: dto.agreedPrice,
          terms: dto.terms,
          state: ContractState.DRAFT,
        },
        include: CONTRACT_INCLUDE,
      });

      await tx.auditLog.create({
        data: {
          entityType: 'Contract',
          entityId: created.id,
          action: 'CONTRACT_DRAFTED',
          newStatus: ContractState.DRAFT,
          actorId: user.id,
        },
      });

      return created;
    });

    return this.toResponse(contract);
  }

  async findAll(
    query: ListContractsQueryDto,
    user: ActiveUserData,
  ): Promise<PaginatedResult<ReturnType<ContractsService['toResponse']>>> {
    const {
      page = 1,
      limit = 10,
      type,
      state,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const scopeWhere = await this.buildScopeFilter(user);

    const where: Prisma.ContractWhereInput = {
      ...scopeWhere,
      ...(type && { type }),
      ...(state && {
        state:
          user.role === Role.BUYER && state === ContractState.DRAFT
            ? undefined
            : state,
      }),
    };

    if (user.role === Role.BUYER && state === ContractState.DRAFT) {
      return createPaginatedResponse([], 0, page, limit);
    }

    const [contracts, total] = await this.prisma.$transaction([
      this.prisma.contract.findMany({
        where,
        include: CONTRACT_INCLUDE,
        orderBy: { [sortBy]: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.contract.count({ where }),
    ]);

    return createPaginatedResponse(
      contracts.map((contract) => this.toResponse(contract)),
      total,
      page,
      limit,
    );
  }

  async findOne(id: string, user: ActiveUserData) {
    const contract = await this.loadContractOrThrow(id);
    this.assertCanViewContract(contract, user);
    return this.toResponse(contract);
  }

  async update(id: string, dto: UpdateContractDto, user: ActiveUserData) {
    const contract = await this.loadContractOrThrow(id);

    if (contract.agent.userId !== user.id) {
      throw new ForbiddenException(
        'Only the assigned agent can update this contract',
      );
    }

    if (contract.state !== ContractState.DRAFT) {
      throw new BadRequestException(
        'Contract terms can only be updated while in DRAFT state',
      );
    }

    if (
      dto.type === undefined &&
      dto.agreedPrice === undefined &&
      dto.terms === undefined
    ) {
      return this.toResponse(contract);
    }

    const updated = await this.prisma.contract.update({
      where: { id: contract.id },
      data: {
        ...(dto.type !== undefined && { type: dto.type }),
        ...(dto.agreedPrice !== undefined && { agreedPrice: dto.agreedPrice }),
        ...(dto.terms !== undefined && { terms: dto.terms }),
      },
      include: CONTRACT_INCLUDE,
    });

    return this.toResponse(updated);
  }

  async requestSignatures(id: string, user: ActiveUserData) {
    const contract = await this.loadContractOrThrow(id);

    if (contract.agent.userId !== user.id) {
      throw new ForbiddenException(
        'Only the assigned agent can publish this contract for signatures',
      );
    }

    if (contract.state !== ContractState.DRAFT) {
      throw new BadRequestException(
        'Only DRAFT contracts can be published for signatures',
      );
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.contract.update({
        where: { id: contract.id },
        data: { state: ContractState.AWAITING_SIGNATURES },
        include: CONTRACT_INCLUDE,
      }),
      this.prisma.auditLog.create({
        data: {
          entityType: 'Contract',
          entityId: contract.id,
          action: 'CONTRACT_PUBLISHED_FOR_SIGNATURES',
          previousStatus: ContractState.DRAFT,
          newStatus: ContractState.AWAITING_SIGNATURES,
          actorId: user.id,
        },
      }),
    ]);

    return this.toResponse(updated);
  }

  async sign(id: string, dto: SignContractDto, user: ActiveUserData) {
    const contract = await this.loadContractOrThrow(id);

    if (contract.state !== ContractState.AWAITING_SIGNATURES) {
      throw new BadRequestException(
        'Contract must be in AWAITING_SIGNATURES state to sign',
      );
    }

    const isBuyerSigner =
      user.role === Role.BUYER && contract.buyerId === user.id;
    const isAgentSigner =
      user.role === Role.AGENT && contract.agent.userId === user.id;

    if (!isBuyerSigner && !isAgentSigner) {
      throw new ForbiddenException(
        'You are not an authorized signer for this contract',
      );
    }

    if (contract.signatures.some((sig) => sig.signerId === user.id)) {
      throw new ConflictException('You have already signed this contract');
    }

    try {
      await this.prisma.contractSignature.create({
        data: {
          contractId: contract.id,
          signerId: user.id,
          signatureImageRef: dto.signatureImageRef,
        },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new ConflictException('You have already signed this contract');
      }
      throw error;
    }

    const refreshed = await this.loadContractOrThrow(contract.id);
    const buyerSigned = refreshed.signatures.some(
      (sig) => sig.signerId === refreshed.buyerId,
    );
    const agentSigned = refreshed.signatures.some(
      (sig) => sig.signerId === refreshed.agent.userId,
    );

    if (!buyerSigned || !agentSigned) {
      await this.prisma.auditLog.create({
        data: {
          entityType: 'Contract',
          entityId: contract.id,
          action: 'CONTRACT_PARTIALLY_SIGNED',
          previousStatus: ContractState.AWAITING_SIGNATURES,
          newStatus: ContractState.AWAITING_SIGNATURES,
          actorId: user.id,
        },
      });

      return this.toResponse(refreshed);
    }

    const signedAt = new Date();
    const { pdfRef, pdfHash } = await this.contractPdfService.generateAndStore({
      id: refreshed.id,
      type: refreshed.type,
      agreedPrice: refreshed.agreedPrice.toNumber(),
      currency: refreshed.listing.currency,
      terms: refreshed.terms,
      signedAt,
      listing: {
        title: refreshed.listing.title,
        propertyType: refreshed.listing.propertyType,
        city: refreshed.listing.city,
        subCity: refreshed.listing.subCity,
        areaOrAddress: refreshed.listing.areaOrAddress,
        sizeM2: refreshed.listing.sizeM2.toNumber(),
      },
      buyer: refreshed.buyer,
      agent: refreshed.agent.user,
      company: refreshed.company
        ? {
            legalName: refreshed.company.legalName,
            registrationNumber: refreshed.company.registrationNumber,
            address: refreshed.company.address,
          }
        : null,
      signatures: refreshed.signatures.map((sig) => ({
        signerId: sig.signerId,
        signerName: sig.signer.fullName,
        signerRole: sig.signer.role,
        signatureImageRef: sig.signatureImageRef,
        signedAt: sig.signedAt,
      })),
    });

    const [finalized] = await this.prisma.$transaction([
      this.prisma.contract.update({
        where: { id: refreshed.id },
        data: {
          state: ContractState.SIGNED,
          signedAt,
          pdfRef,
          pdfHash,
        },
        include: CONTRACT_INCLUDE,
      }),
      this.prisma.auditLog.create({
        data: {
          entityType: 'Contract',
          entityId: refreshed.id,
          action: 'CONTRACT_SIGNED',
          previousStatus: ContractState.AWAITING_SIGNATURES,
          newStatus: ContractState.SIGNED,
          actorId: user.id,
        },
      }),
    ]);

    return this.toResponse(finalized);
  }

  async getSignedPdf(id: string, user: ActiveUserData) {
    const contract = await this.loadContractOrThrow(id);
    this.assertCanViewContract(contract, user);

    if (
      contract.state !== ContractState.SIGNED ||
      !contract.pdfRef ||
      !contract.pdfHash
    ) {
      throw new BadRequestException(
        'Signed PDF is only available after both parties have signed',
      );
    }

    const buffer = await this.contractPdfService.readAndVerify(
      contract.pdfRef,
      contract.pdfHash,
    );

    return {
      buffer,
      filename: `contract-${contract.id}.pdf`,
      pdfHash: contract.pdfHash,
    };
  }

  private async loadContractOrThrow(
    id: string,
  ): Promise<ContractWithRelations> {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: CONTRACT_INCLUDE,
    });

    if (!contract) {
      throw new NotFoundException('Contract not found');
    }

    return contract;
  }

  private async assertCanDraftForListing(
    listing: { agentId: string; companyId: string },
    user: ActiveUserData,
  ): Promise<void> {
    if (user.role === Role.AGENT) {
      const agent = await this.prisma.agent.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      if (!agent || agent.id !== listing.agentId) {
        throw new ForbiddenException(
          'You can only draft contracts for listings assigned to you',
        );
      }
      return;
    }

    if (user.role === Role.COMPANY) {
      const company = await this.prisma.company.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      if (!company || company.id !== listing.companyId) {
        throw new ForbiddenException(
          'You can only draft contracts for listings owned by your company',
        );
      }
      return;
    }

    throw new ForbiddenException('Insufficient permissions to draft contract');
  }

  private async buildScopeFilter(
    user: ActiveUserData,
  ): Promise<Prisma.ContractWhereInput> {
    if (user.role === Role.ADMIN) {
      return {};
    }

    if (user.role === Role.BUYER) {
      return {
        buyerId: user.id,
        state: { not: ContractState.DRAFT },
      };
    }

    if (user.role === Role.AGENT) {
      const agent = await this.prisma.agent.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      return { agentId: agent?.id ?? '__none__' };
    }

    if (user.role === Role.COMPANY) {
      const company = await this.prisma.company.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      return { companyId: company?.id ?? '__none__' };
    }

    throw new ForbiddenException('Unsupported role');
  }

  private assertCanViewContract(
    contract: ContractWithRelations,
    user: ActiveUserData,
  ): void {
    if (user.role === Role.ADMIN) {
      return;
    }
    if (user.role === Role.BUYER && contract.buyerId === user.id) {
      if (contract.state === ContractState.DRAFT) {
        throw new ForbiddenException(
          'Draft contracts are not visible until published for signatures',
        );
      }
      return;
    }
    if (user.role === Role.AGENT && contract.agent.userId === user.id) {
      return;
    }
    if (user.role === Role.COMPANY && contract.company?.userId === user.id) {
      return;
    }

    throw new ForbiddenException('You do not have access to this contract');
  }

  private toResponse(contract: ContractWithRelations) {
    const buyerSigned = contract.signatures.some(
      (sig) => sig.signerId === contract.buyerId,
    );
    const agentSigned = contract.signatures.some(
      (sig) => sig.signerId === contract.agent.userId,
    );

    return {
      id: contract.id,
      type: contract.type,
      listingId: contract.listingId,
      buyerId: contract.buyerId,
      agentId: contract.agentId,
      companyId: contract.companyId,
      agreedPrice: contract.agreedPrice.toNumber(),
      terms: contract.terms,
      state: contract.state,
      pdfRef: contract.pdfRef,
      pdfHash: contract.pdfHash,
      createdAt: contract.createdAt,
      updatedAt: contract.updatedAt,
      signedAt: contract.signedAt,
      signatureStatus: {
        buyerSigned,
        agentSigned,
        isPartiallySigned:
          contract.state === ContractState.AWAITING_SIGNATURES &&
          buyerSigned !== agentSigned,
        signedCount: contract.signatures.length,
      },
      listing: {
        ...contract.listing,
        sizeM2: contract.listing.sizeM2.toNumber(),
        totalPrice: contract.listing.totalPrice.toNumber(),
      },
      buyer: contract.buyer,
      agent: {
        id: contract.agent.id,
        userId: contract.agent.userId,
        fullName: contract.agent.user.fullName,
        email: contract.agent.user.email,
        phone: contract.agent.user.phone,
      },
      company: contract.company
        ? {
            id: contract.company.id,
            legalName: contract.company.legalName,
            registrationNumber: contract.company.registrationNumber,
            contactEmail: contract.company.contactEmail,
            contactPhone: contract.company.contactPhone,
          }
        : null,
      signatures: contract.signatures.map((sig) => ({
        id: sig.id,
        signerId: sig.signerId,
        signerName: sig.signer.fullName,
        signerRole: sig.signer.role,
        signatureImageRef: sig.signatureImageRef,
        signedAt: sig.signedAt,
      })),
    };
  }
}
