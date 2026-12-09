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
  ActivityEventType,
  ListingState,
  Prisma,
  VerificationState,
} from '../../generated/prisma/client';
import {
  AddListingImageDto,
  CreateListingDto,
  ListingQueryDto,
  MAX_LISTING_IMAGES,
  MyListingsQueryDto,
  ReorderListingImagesDto,
  SavedListingsQueryDto,
  UpdateListingDto,
} from './dto';
import {
  formatListingResponse,
  LISTING_INCLUDE,
  ListingImageResponse,
  ListingResponse,
  ListingWithRelations,
} from './listing-response.helper';

export { ListingImageResponse, ListingResponse };

/**
 * Changing any of these on an APPROVED listing sends it back to
 * PENDING_REVIEW (pricing and legal terms need admin sign-off again).
 * Other edits are saved without re-review.
 */
export const REVIEW_SENSITIVE_FIELDS = [
  'totalPrice',
  'currency',
  'paymentTerms',
  'sizeM2',
] as const;

export type SavedListingResponse = ListingResponse & { savedAt: Date };

export interface ModerationQuery {
  page?: number;
  limit?: number;
  state?: ListingState;
  companyId?: string;
  search?: string;
}

export interface ReviewDecision {
  state: typeof ListingState.APPROVED | typeof ListingState.REJECTED;
  /** Required when rejecting */
  rejectionReason?: string;
}

/** The agent or company acting on a listing. */
type Author =
  | {
      role: Role.AGENT;
      agentId: string;
      companyId: string;
      verificationState: VerificationState;
    }
  | {
      role: Role.COMPANY;
      companyId: string;
      verificationState: VerificationState;
    };

@Injectable()
export class ListingsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------------
  // Public
  // ---------------------------------------------------------------------

  async findAll(
    query: ListingQueryDto,
  ): Promise<PaginatedResult<ListingResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      city,
      subCity,
      propertyType,
      minPrice,
      maxPrice,
      bedrooms,
      finishingLevel,
      minSize,
      maxSize,
      search,
    } = query;

    this.assertRange('minPrice', 'maxPrice', minPrice, maxPrice);
    this.assertRange('minSize', 'maxSize', minSize, maxSize);

    const where: Prisma.ListingWhereInput = {
      state: ListingState.APPROVED,
      deletedAt: null,
      ...(city && { city: { equals: city, mode: 'insensitive' } }),
      ...(subCity && { subCity: { equals: subCity, mode: 'insensitive' } }),
      ...(propertyType && { propertyType }),
      ...(finishingLevel && { finishingLevel }),
      ...(bedrooms !== undefined && { bedrooms: { gte: bedrooms } }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        totalPrice: { gte: minPrice, lte: maxPrice },
      }),
      ...((minSize !== undefined || maxSize !== undefined) && {
        sizeM2: { gte: minSize, lte: maxSize },
      }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { areaOrAddress: { contains: search, mode: 'insensitive' } },
          { subCity: { contains: search, mode: 'insensitive' } },
          { city: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    return this.paginate(where, page, limit, sortBy, sortOrder);
  }

  /**
   * Anyone can see an APPROVED listing. Drafts and listings under review
   * are only visible to their agent, their company, and admins.
   */
  async findOne(id: string, viewer?: ActiveUserData): Promise<ListingResponse> {
    const listing = await this.prisma.listing.findFirst({
      where: { id, deletedAt: null },
      include: LISTING_INCLUDE,
    });

    if (!listing || !this.canView(listing, viewer)) {
      throw new NotFoundException('Listing not found');
    }

    return this.toResponse(listing);
  }

  // ---------------------------------------------------------------------
  // Moderation (ADMIN, via /admin/listings)
  // ---------------------------------------------------------------------

  /** Review queue: oldest submission first, so nothing waits forever. */
  async findForModeration(
    query: ModerationQuery,
  ): Promise<PaginatedResult<ListingResponse>> {
    const {
      page = 1,
      limit = 10,
      state = ListingState.PENDING_REVIEW,
      companyId,
      search,
    } = query;

    const where: Prisma.ListingWhereInput = {
      state,
      deletedAt: null,
      ...(companyId && { companyId }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { company: { legalName: { contains: search, mode: 'insensitive' } } },
        ],
      }),
    };

    return this.paginate(where, page, limit, 'updatedAt', 'ASC');
  }

  /** PENDING_REVIEW -> APPROVED (goes live) or REJECTED (needs revision). */
  async review(
    id: string,
    decision: ReviewDecision,
    adminId: string,
  ): Promise<ListingResponse> {
    const listing = await this.prisma.listing.findFirst({
      where: { id, deletedAt: null },
      select: {
        state: true,
        company: { select: { verificationState: true } },
        agent: { select: { verificationState: true } },
      },
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }
    if (listing.state !== ListingState.PENDING_REVIEW) {
      throw new ConflictException(
        `Only listings awaiting review can be moderated (this one is ${listing.state})`,
      );
    }

    const approved = decision.state === ListingState.APPROVED;
    const reason = approved ? null : decision.rejectionReason?.trim() || null;
    if (!approved && !reason) {
      throw new BadRequestException('A rejectionReason is required to reject');
    }
    // Checked at submit time too, but a company can lose verification
    // while its listing waits in the queue
    if (
      approved &&
      (listing.company.verificationState !== VerificationState.APPROVED ||
        listing.agent.verificationState !== VerificationState.APPROVED)
    ) {
      throw new ConflictException(
        'The listing’s company and agent must both be verified before it can be approved',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      // Guarded on the state we checked, so two admins can't both decide
      const { count } = await tx.listing.updateMany({
        where: { id, state: ListingState.PENDING_REVIEW, deletedAt: null },
        data: {
          state: decision.state,
          rejectionReason: reason,
          reviewedBy: adminId,
          reviewedAt: new Date(),
        },
      });
      if (count === 0) {
        throw new ConflictException('This listing was just moderated');
      }

      await tx.auditLog.create({
        data: {
          entityType: 'Listing',
          entityId: id,
          action: approved ? 'LISTING_APPROVED' : 'LISTING_REJECTED',
          actorId: adminId,
          previousStatus: ListingState.PENDING_REVIEW,
          newStatus: decision.state,
          reason,
        },
      });

      return tx.listing.findUniqueOrThrow({
        where: { id },
        include: LISTING_INCLUDE,
      });
    });

    return this.toResponse(updated);
  }

  // ---------------------------------------------------------------------
  // Authoring (AGENT / COMPANY)
  // ---------------------------------------------------------------------

  async create(
    dto: CreateListingDto,
    user: ActiveUserData,
  ): Promise<ListingResponse> {
    const author = await this.getAuthor(user);
    const agentId = await this.resolveAgentId(author, dto.agentId);
    const { images, ...fields } = dto;
    delete fields.agentId;

    const listing = await this.prisma.listing.create({
      data: {
        ...fields,
        currency: fields.currency ?? 'ETB',
        companyId: author.companyId,
        agentId,
        state: ListingState.DRAFT,
        images: images?.length
          ? {
              create: images.map((fileRef, position) => ({
                fileRef,
                position,
              })),
            }
          : undefined,
      },
      include: LISTING_INCLUDE,
    });

    return this.toResponse(listing);
  }

  async findMine(
    query: MyListingsQueryDto,
    user: ActiveUserData,
  ): Promise<PaginatedResult<ListingResponse>> {
    const author = await this.getAuthor(user);
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      state,
    } = query;

    const where: Prisma.ListingWhereInput = {
      deletedAt: null,
      ...(author.role === Role.AGENT
        ? { agentId: author.agentId }
        : { companyId: author.companyId }),
      ...(state && { state }),
    };

    return this.paginate(where, page, limit, sortBy, sortOrder);
  }

  async update(
    id: string,
    dto: UpdateListingDto,
    user: ActiveUserData,
  ): Promise<ListingResponse> {
    const author = await this.getAuthor(user);
    const listing = await this.getOwnedListing(id, author);

    const { agentId: requestedAgentId, ...fields } = dto;
    const data: Prisma.ListingUncheckedUpdateInput = { ...fields };

    if (requestedAgentId !== undefined) {
      data.agentId = await this.resolveAgentId(author, requestedAgentId);
    }

    if (
      listing.state === ListingState.APPROVED &&
      this.changesReviewSensitiveFields(listing, fields)
    ) {
      data.state = ListingState.PENDING_REVIEW;
    }

    const updateListing = this.prisma.listing.update({
      where: { id },
      data,
      include: LISTING_INCLUDE,
    });

    if (data.state === undefined) {
      return this.toResponse(await updateListing);
    }

    const [updated] = await this.prisma.$transaction([
      updateListing,
      this.auditLogCreate(id, 'LISTING_RESUBMITTED', user.id, listing.state, {
        newStatus: ListingState.PENDING_REVIEW,
        reason: 'Pricing or legal terms changed on an approved listing',
      }),
    ]);

    return this.toResponse(updated);
  }

  /** DRAFT or REJECTED -> PENDING_REVIEW */
  async submit(id: string, user: ActiveUserData): Promise<ListingResponse> {
    const author = await this.getAuthor(user);
    const listing = await this.getOwnedListing(id, author);

    if (
      listing.state !== ListingState.DRAFT &&
      listing.state !== ListingState.REJECTED
    ) {
      throw new ConflictException(
        `Only DRAFT or REJECTED listings can be submitted (current state: ${listing.state})`,
      );
    }

    if (listing.company.verificationState !== VerificationState.APPROVED) {
      throw new ForbiddenException(
        'Your company must be verified before listings can be submitted',
      );
    }

    if (listing.agent.verificationState !== VerificationState.APPROVED) {
      throw new ForbiddenException(
        'The assigned agent must be approved by the company before the listing can be submitted',
      );
    }

    if (listing.images.length === 0) {
      throw new BadRequestException(
        'Add at least one image before submitting the listing',
      );
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.listing.update({
        where: { id },
        data: { state: ListingState.PENDING_REVIEW, rejectionReason: null },
        include: LISTING_INCLUDE,
      }),
      this.auditLogCreate(id, 'LISTING_SUBMITTED', user.id, listing.state, {
        newStatus: ListingState.PENDING_REVIEW,
      }),
    ]);

    return this.toResponse(updated);
  }

  /** Soft delete: the listing disappears everywhere but stays in the DB. */
  async remove(
    id: string,
    user: ActiveUserData,
  ): Promise<{ id: string; deletedAt: Date }> {
    const author = await this.getAuthor(user);
    const listing = await this.getOwnedListing(id, author);
    const deletedAt = new Date();

    await this.prisma.$transaction([
      this.prisma.listing.update({ where: { id }, data: { deletedAt } }),
      this.auditLogCreate(id, 'LISTING_ARCHIVED', user.id, listing.state, {
        newStatus: 'ARCHIVED',
      }),
    ]);

    return { id, deletedAt };
  }

  // ---------------------------------------------------------------------
  // Gallery
  // ---------------------------------------------------------------------

  async addImage(
    id: string,
    dto: AddListingImageDto,
    user: ActiveUserData,
  ): Promise<ListingImageResponse[]> {
    const author = await this.getAuthor(user);
    await this.getOwnedListing(id, author);

    return this.prisma.$transaction(async (tx) => {
      const count = await tx.listingImage.count({ where: { listingId: id } });
      if (count >= MAX_LISTING_IMAGES) {
        throw new BadRequestException(
          `A listing can have at most ${MAX_LISTING_IMAGES} images`,
        );
      }

      const position =
        dto.position === undefined || dto.position > count
          ? count
          : dto.position;

      await tx.listingImage.updateMany({
        where: { listingId: id, position: { gte: position } },
        data: { position: { increment: 1 } },
      });
      await tx.listingImage.create({
        data: { listingId: id, fileRef: dto.fileRef, position },
      });

      return this.getGallery(tx, id);
    });
  }

  async reorderImages(
    id: string,
    dto: ReorderListingImagesDto,
    user: ActiveUserData,
  ): Promise<ListingImageResponse[]> {
    const author = await this.getAuthor(user);
    const listing = await this.getOwnedListing(id, author);

    const currentIds = new Set(listing.images.map((image) => image.id));
    const sameSet =
      dto.imageIds.length === currentIds.size &&
      dto.imageIds.every((imageId) => currentIds.has(imageId));

    if (!sameSet) {
      throw new BadRequestException(
        'imageIds must list every image of this listing exactly once',
      );
    }

    await this.prisma.$transaction(
      dto.imageIds.map((imageId, position) =>
        this.prisma.listingImage.update({
          where: { id: imageId },
          data: { position },
        }),
      ),
    );

    return this.getGallery(this.prisma, id);
  }

  async removeImage(
    id: string,
    imageId: string,
    user: ActiveUserData,
  ): Promise<ListingImageResponse[]> {
    const author = await this.getAuthor(user);
    const listing = await this.getOwnedListing(id, author);

    const image = listing.images.find((img) => img.id === imageId);
    if (!image) {
      throw new NotFoundException('Image not found on this listing');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.listingImage.delete({ where: { id: imageId } });
      // Close the gap so positions stay 0..n-1
      await tx.listingImage.updateMany({
        where: { listingId: id, position: { gt: image.position } },
        data: { position: { decrement: 1 } },
      });
      return this.getGallery(tx, id);
    });
  }

  // ---------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------

  private async paginate(
    where: Prisma.ListingWhereInput,
    page: number,
    limit: number,
    sortBy: string,
    sortOrder: string,
  ): Promise<PaginatedResult<ListingResponse>> {
    const direction = sortOrder === 'ASC' ? 'asc' : 'desc';
    const [items, total] = await this.prisma.$transaction([
      this.prisma.listing.findMany({
        where,
        include: LISTING_INCLUDE,
        // Tie-break on id so paging is stable when sort values repeat
        orderBy: [{ [sortBy]: direction }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.listing.count({ where }),
    ]);

    return createPaginatedResponse(
      items.map((listing) => this.toResponse(listing)),
      total,
      page,
      limit,
    );
  }

  private canView(
    listing: ListingWithRelations,
    viewer?: ActiveUserData,
  ): boolean {
    if (listing.state === ListingState.APPROVED) return true;
    if (!viewer) return false;
    return (
      viewer.role === Role.ADMIN ||
      listing.agent.userId === viewer.id ||
      listing.company.userId === viewer.id
    );
  }

  private async getAuthor(user: ActiveUserData): Promise<Author> {
    if (user.role === Role.AGENT) {
      const agent = await this.prisma.agent.findUnique({
        where: { userId: user.id },
        select: { id: true, companyId: true, verificationState: true },
      });
      if (!agent) {
        throw new ForbiddenException('No agent profile found for this account');
      }
      return {
        role: Role.AGENT,
        agentId: agent.id,
        companyId: agent.companyId,
        verificationState: agent.verificationState,
      };
    }

    if (user.role === Role.COMPANY) {
      const company = await this.prisma.company.findUnique({
        where: { userId: user.id },
        select: { id: true, verificationState: true },
      });
      if (!company) {
        throw new ForbiddenException(
          'No company profile found for this account',
        );
      }
      return {
        role: Role.COMPANY,
        companyId: company.id,
        verificationState: company.verificationState,
      };
    }

    throw new ForbiddenException('Only agents and companies manage listings');
  }

  /**
   * Agents are always the agent on their own listings. Companies must pick
   * an approved agent from their own roster.
   */
  private async resolveAgentId(
    author: Author,
    requestedAgentId?: string,
  ): Promise<string> {
    if (author.role === Role.AGENT) {
      if (requestedAgentId && requestedAgentId !== author.agentId) {
        throw new ForbiddenException(
          'Agents cannot assign listings to another agent',
        );
      }
      return author.agentId;
    }

    if (!requestedAgentId) {
      throw new BadRequestException(
        'agentId is required when a company creates a listing',
      );
    }

    const agent = await this.prisma.agent.findFirst({
      where: { id: requestedAgentId, companyId: author.companyId },
      select: { id: true, verificationState: true },
    });

    if (!agent) {
      throw new BadRequestException('agentId is not an agent of your company');
    }
    if (agent.verificationState !== VerificationState.APPROVED) {
      throw new BadRequestException('The selected agent is not approved yet');
    }

    return agent.id;
  }

  /** Agents manage their own listings; companies manage all of theirs. */
  private async getOwnedListing(
    id: string,
    author: Author,
  ): Promise<ListingWithRelations> {
    const listing = await this.prisma.listing.findFirst({
      where: { id, deletedAt: null },
      include: LISTING_INCLUDE,
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    const owns =
      author.role === Role.AGENT
        ? listing.agentId === author.agentId
        : listing.companyId === author.companyId;

    if (!owns) {
      throw new ForbiddenException('You can only manage your own listings');
    }

    return listing;
  }

  private changesReviewSensitiveFields(
    listing: ListingWithRelations,
    changes: Omit<UpdateListingDto, 'agentId'>,
  ): boolean {
    return REVIEW_SENSITIVE_FIELDS.some((field) => {
      const next = changes[field];
      if (next === undefined) return false;
      const current = listing[field];
      return current instanceof Prisma.Decimal
        ? !current.equals(next as number)
        : current !== next;
    });
  }

  private getGallery(
    client: Prisma.TransactionClient | PrismaService,
    listingId: string,
  ): Promise<ListingImageResponse[]> {
    return client.listingImage.findMany({
      where: { listingId },
      orderBy: { position: 'asc' },
      select: { id: true, fileRef: true, position: true },
    });
  }

  private assertRange(
    minField: string,
    maxField: string,
    min?: number,
    max?: number,
  ): void {
    if (min !== undefined && max !== undefined && min > max) {
      throw new BadRequestException(
        `${minField} must be less than or equal to ${maxField}`,
      );
    }
  }

  private auditLogCreate(
    listingId: string,
    action: string,
    actorId: string,
    previousStatus: string,
    extra: { newStatus?: string; reason?: string } = {},
  ) {
    return this.prisma.auditLog.create({
      data: {
        entityType: 'Listing',
        entityId: listingId,
        action,
        actorId,
        previousStatus,
        ...extra,
      },
    });
  }

  private async assertApprovedListingExists(listingId: string): Promise<void> {
    const listing = await this.prisma.listing.findFirst({
      where: {
        id: listingId,
        deletedAt: null,
        state: ListingState.APPROVED,
      },
      select: { id: true },
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }
  }

  // ---------------------------------------------------------------------
  // Buyer Signals (View / Save / Unsave / Saved Listings)
  // ---------------------------------------------------------------------

  async logView(listingId: string, buyerId: string) {
    await this.assertApprovedListingExists(listingId);

    const event = await this.prisma.activityEvent.create({
      data: {
        buyerId,
        listingId,
        eventType: ActivityEventType.VIEW,
      },
    });

    return {
      recorded: true,
      eventType: event.eventType,
      listingId,
      occurredAt: event.occurredAt,
    };
  }

  async saveListing(listingId: string, buyerId: string) {
    await this.assertApprovedListingExists(listingId);

    const existing = await this.prisma.savedListing.findUnique({
      where: { buyerId_listingId: { buyerId, listingId } },
    });

    if (existing) {
      return {
        saved: true,
        alreadySaved: true,
        listingId,
        savedAt: existing.savedAt,
      };
    }

    const [saved] = await this.prisma.$transaction([
      this.prisma.savedListing.create({
        data: { buyerId, listingId },
      }),
      this.prisma.activityEvent.create({
        data: {
          buyerId,
          listingId,
          eventType: ActivityEventType.SAVE,
        },
      }),
    ]);

    return {
      saved: true,
      alreadySaved: false,
      listingId,
      savedAt: saved.savedAt,
    };
  }

  async unsaveListing(listingId: string, buyerId: string) {
    const existing = await this.prisma.savedListing.findUnique({
      where: { buyerId_listingId: { buyerId, listingId } },
    });

    if (!existing) {
      throw new NotFoundException('Saved listing not found');
    }

    await this.prisma.$transaction([
      this.prisma.savedListing.delete({
        where: { buyerId_listingId: { buyerId, listingId } },
      }),
      this.prisma.activityEvent.create({
        data: {
          buyerId,
          listingId,
          eventType: ActivityEventType.UNSAVE,
        },
      }),
    ]);

    return {
      saved: false,
      listingId,
    };
  }

  async getSavedListings(
    query: SavedListingsQueryDto,
    buyerId: string,
  ): Promise<PaginatedResult<SavedListingResponse>> {
    const { page = 1, limit = 10, sortOrder = 'DESC' } = query;

    const where: Prisma.SavedListingWhereInput = {
      buyerId,
      listing: {
        deletedAt: null,
        state: ListingState.APPROVED,
      },
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.savedListing.findMany({
        where,
        include: {
          listing: { include: LISTING_INCLUDE },
        },
        orderBy: { savedAt: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.savedListing.count({ where }),
    ]);

    const items = rows.map((row) => ({
      ...this.toResponse(row.listing),
      savedAt: row.savedAt,
    }));

    return createPaginatedResponse(items, total, page, limit);
  }

  private toResponse(listing: ListingWithRelations): ListingResponse {
    return formatListingResponse(listing);
  }
}
