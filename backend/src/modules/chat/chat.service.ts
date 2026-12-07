import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginatedResult } from '../../common/interfaces';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { PrismaService } from '../../database/prisma.service';
import {
  ListingState,
  Prisma,
  VerificationState,
} from '../../generated/prisma/client';
import {
  ConversationsQueryDto,
  MessagesQueryDto,
  StartConversationDto,
} from './dto';

const MESSAGE_SELECT = {
  id: true,
  conversationId: true,
  senderId: true,
  body: true,
  sentAt: true,
  isRead: true,
} satisfies Prisma.MessageSelect;

export type MessageResponse = Prisma.MessageGetPayload<{
  select: typeof MESSAGE_SELECT;
}>;

/** Messages sent by the other participant that this user has not read. */
const unreadFor = (userId: string): Prisma.MessageWhereInput => ({
  isRead: false,
  senderId: { not: userId },
});

const conversationInclude = (userId: string) =>
  ({
    buyer: { select: { id: true, fullName: true } },
    agent: {
      select: { id: true, userId: true, user: { select: { fullName: true } } },
    },
    listing: { select: { id: true, title: true } },
    messages: {
      orderBy: [{ sentAt: 'desc' }, { id: 'desc' }],
      take: 1,
      select: MESSAGE_SELECT,
    },
    _count: { select: { messages: { where: unreadFor(userId) } } },
  }) satisfies Prisma.ConversationInclude;

type ConversationWithRelations = Prisma.ConversationGetPayload<{
  include: ReturnType<typeof conversationInclude>;
}>;

export interface ConversationResponse {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  listing: { id: string; title: string } | null;
  buyer: { userId: string; fullName: string };
  agent: { id: string; userId: string; fullName: string };
  lastMessage: MessageResponse | null;
  unreadCount: number;
}

/** User IDs of both sides of a conversation (buyer user + agent user). */
export interface ConversationParticipants {
  conversationId: string;
  buyerUserId: string;
  agentUserId: string;
}

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async getConversations(
    userId: string,
    query: ConversationsQueryDto,
  ): Promise<PaginatedResult<ConversationResponse>> {
    const { page = 1, limit = 10 } = query;
    const where: Prisma.ConversationWhereInput = {
      OR: [{ buyerId: userId }, { agent: { userId } }],
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.conversation.findMany({
        where,
        include: conversationInclude(userId),
        // Most recent activity first; sending a message bumps updatedAt
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.conversation.count({ where }),
    ]);

    return createPaginatedResponse(
      items.map((c) => this.toConversationResponse(c)),
      total,
      page,
      limit,
    );
  }

  /**
   * Opens a thread between the buyer and an agent. If the same thread
   * (same agent and listing) already exists, it is returned instead.
   */
  async startConversation(
    buyerId: string,
    dto: StartConversationDto,
  ): Promise<ConversationResponse> {
    const agent = await this.prisma.agent.findFirst({
      where: {
        id: dto.agentId,
        verificationState: VerificationState.APPROVED,
        user: { deletedAt: null },
      },
      select: { id: true },
    });

    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    if (dto.listingId) {
      const listing = await this.prisma.listing.findFirst({
        where: {
          id: dto.listingId,
          state: ListingState.APPROVED,
          deletedAt: null,
        },
        select: { agentId: true },
      });

      if (!listing) {
        throw new NotFoundException('Listing not found');
      }
      if (listing.agentId !== agent.id) {
        throw new BadRequestException(
          'This listing is handled by a different agent',
        );
      }
    }

    const include = conversationInclude(buyerId);
    const listingId = dto.listingId ?? null;

    const existing = await this.prisma.conversation.findFirst({
      where: { buyerId, agentId: agent.id, listingId },
      include,
    });

    const conversation =
      existing ??
      (await this.prisma.conversation.create({
        data: { buyerId, agentId: agent.id, listingId },
        include,
      }));

    return this.toConversationResponse(conversation);
  }

  async getMessages(
    conversationId: string,
    userId: string,
    query: MessagesQueryDto,
  ): Promise<PaginatedResult<MessageResponse>> {
    await this.getParticipants(conversationId, userId);
    const { page = 1, limit = 10, before } = query;

    const where: Prisma.MessageWhereInput = {
      conversationId,
      ...(before && { sentAt: { lt: before } }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.message.findMany({
        where,
        select: MESSAGE_SELECT,
        // Newest first, so page 1 is what a chat window shows
        orderBy: [{ sentAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.message.count({ where }),
    ]);

    return createPaginatedResponse(items, total, page, limit);
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    body: string,
  ): Promise<{
    message: MessageResponse;
    participants: ConversationParticipants;
  }> {
    const participants = await this.getParticipants(conversationId, senderId);

    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: { conversationId, senderId, body },
        select: MESSAGE_SELECT,
      }),
      // Bump the thread to the top of both participants' lists
      this.prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      }),
    ]);

    return { message, participants };
  }

  /** Marks every message from the other participant as read. */
  async markAsRead(
    conversationId: string,
    userId: string,
  ): Promise<{
    result: { conversationId: string; readerId: string; updated: number };
    participants: ConversationParticipants;
  }> {
    const participants = await this.getParticipants(conversationId, userId);

    const { count } = await this.prisma.message.updateMany({
      where: { conversationId, ...unreadFor(userId) },
      data: { isRead: true },
    });

    return {
      result: { conversationId, readerId: userId, updated: count },
      participants,
    };
  }

  /**
   * Returns both participants' user IDs, or 404 when the conversation does
   * not exist or the user is not part of it (so IDs can't be probed).
   */
  async getParticipants(
    conversationId: string,
    userId: string,
  ): Promise<ConversationParticipants> {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true, buyerId: true, agent: { select: { userId: true } } },
    });

    if (
      !conversation ||
      (conversation.buyerId !== userId && conversation.agent.userId !== userId)
    ) {
      throw new NotFoundException('Conversation not found');
    }

    return {
      conversationId: conversation.id,
      buyerUserId: conversation.buyerId,
      agentUserId: conversation.agent.userId,
    };
  }

  private toConversationResponse(
    conversation: ConversationWithRelations,
  ): ConversationResponse {
    return {
      id: conversation.id,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      listing: conversation.listing,
      buyer: {
        userId: conversation.buyer.id,
        fullName: conversation.buyer.fullName,
      },
      agent: {
        id: conversation.agent.id,
        userId: conversation.agent.userId,
        fullName: conversation.agent.user.fullName,
      },
      lastMessage: conversation.messages[0] ?? null,
      unreadCount: conversation._count.messages,
    };
  }
}
