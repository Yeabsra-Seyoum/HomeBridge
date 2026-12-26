import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  let service: ChatService;

  const mockPrisma = {
    agent: { findFirst: jest.fn() },
    listing: { findFirst: jest.fn() },
    conversation: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const conversationRow = (overrides: Record<string, unknown> = {}) => ({
    id: 'conv-1',
    buyerId: 'buyer-user',
    agentId: 'agent-1',
    listingId: 'listing-1',
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-02T00:00:00Z'),
    buyer: { id: 'buyer-user', fullName: 'Buyer One' },
    agent: {
      id: 'agent-1',
      userId: 'agent-user',
      user: { fullName: 'Agent One' },
    },
    listing: { id: 'listing-1', title: 'Bole apartment' },
    messages: [],
    _count: { messages: 0 },
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ChatService(mockPrisma as unknown as PrismaService);
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );
    mockPrisma.conversation.findUnique.mockResolvedValue({
      id: 'conv-1',
      buyerId: 'buyer-user',
      agent: { userId: 'agent-user' },
    });
  });

  describe('getConversations', () => {
    it("lists the user's threads as buyer or agent with last message and unread count", async () => {
      const last = {
        id: 'm9',
        conversationId: 'conv-1',
        senderId: 'agent-user',
        body: 'See you Saturday',
        sentAt: new Date(),
        isRead: false,
      };
      mockPrisma.conversation.findMany.mockResolvedValue([
        conversationRow({ messages: [last], _count: { messages: 3 } }),
      ]);
      mockPrisma.conversation.count.mockResolvedValue(1);

      const result = await service.getConversations('buyer-user', {
        page: 1,
        limit: 10,
      });

      const args = mockPrisma.conversation.findMany.mock.calls[0][0];
      expect(args.where).toEqual({
        OR: [{ buyerId: 'buyer-user' }, { agent: { userId: 'buyer-user' } }],
      });
      expect(args.include._count.select.messages.where).toEqual({
        isRead: false,
        senderId: { not: 'buyer-user' },
      });
      expect(args.orderBy[0]).toEqual({ updatedAt: 'desc' });
      expect(result.items[0]).toMatchObject({
        id: 'conv-1',
        lastMessage: last,
        unreadCount: 3,
        agent: { id: 'agent-1', userId: 'agent-user', fullName: 'Agent One' },
        buyer: { userId: 'buyer-user', fullName: 'Buyer One' },
      });
    });
  });

  describe('startConversation', () => {
    beforeEach(() => {
      mockPrisma.agent.findFirst.mockResolvedValue({ id: 'agent-1' });
      mockPrisma.listing.findFirst.mockResolvedValue({ agentId: 'agent-1' });
    });

    it('creates a new thread with an approved agent about their listing', async () => {
      mockPrisma.conversation.findUnique.mockResolvedValue(null);
      mockPrisma.conversation.create.mockResolvedValue(conversationRow());

      await service.startConversation('buyer-user', {
        agentId: 'agent-1',
        listingId: 'listing-1',
      });

      expect(mockPrisma.agent.findFirst.mock.calls[0][0].where).toMatchObject({
        id: 'agent-1',
        verificationState: 'APPROVED',
        company: { verificationState: 'APPROVED' },
      });
      // Only published listings can be chatted about
      expect(mockPrisma.listing.findFirst.mock.calls[0][0].where).toEqual({
        id: 'listing-1',
        state: 'APPROVED',
        deletedAt: null,
        company: { verificationState: 'APPROVED' },
      });
      expect(mockPrisma.conversation.create.mock.calls[0][0].data).toEqual({
        buyerId: 'buyer-user',
        agentId: 'agent-1',
        listingId: 'listing-1',
      });
    });

    it('returns the existing thread instead of creating a duplicate', async () => {
      mockPrisma.conversation.findUnique.mockResolvedValue(conversationRow());

      const result = await service.startConversation('buyer-user', {
        agentId: 'agent-1',
        listingId: 'listing-1',
      });

      expect(result.id).toBe('conv-1');
      expect(mockPrisma.conversation.findUnique.mock.calls[0][0].where).toEqual(
        {
          buyerId_agentId_listingId: {
            buyerId: 'buyer-user',
            agentId: 'agent-1',
            listingId: 'listing-1',
          },
        },
      );
      expect(mockPrisma.conversation.create).not.toHaveBeenCalled();
    });

    it('returns the thread a parallel request created first', async () => {
      mockPrisma.conversation.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(conversationRow());
      mockPrisma.conversation.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('duplicate', {
          code: 'P2002',
          clientVersion: 'test',
        }),
      );

      await expect(
        service.startConversation('buyer-user', {
          agentId: 'agent-1',
          listingId: 'listing-1',
        }),
      ).resolves.toMatchObject({ id: 'conv-1' });
    });

    it('404s for an unknown or unapproved agent', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(null);
      await expect(
        service.startConversation('buyer-user', {
          agentId: 'x',
          listingId: 'listing-1',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('404s for a listing that is not approved', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue(null);
      await expect(
        service.startConversation('buyer-user', {
          agentId: 'agent-1',
          listingId: 'draft-listing',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a listing that belongs to another agent', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue({ agentId: 'agent-2' });
      await expect(
        service.startConversation('buyer-user', {
          agentId: 'agent-1',
          listingId: 'listing-1',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('participant checks', () => {
    it('allows the buyer and the agent', async () => {
      await expect(
        service.getParticipants('conv-1', 'buyer-user'),
      ).resolves.toEqual({
        conversationId: 'conv-1',
        buyerUserId: 'buyer-user',
        agentUserId: 'agent-user',
      });
      await expect(
        service.getParticipants('conv-1', 'agent-user'),
      ).resolves.toBeDefined();
    });

    it('404s for anyone else and for unknown conversations', async () => {
      await expect(
        service.getMessages('conv-1', 'stranger', {}),
      ).rejects.toBeInstanceOf(NotFoundException);

      mockPrisma.conversation.findUnique.mockResolvedValue(null);
      await expect(
        service.sendMessage('nope', 'buyer-user', 'hi'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(mockPrisma.message.create).not.toHaveBeenCalled();
    });
  });

  describe('getMessages', () => {
    it('returns newest first and supports the before cursor', async () => {
      mockPrisma.message.findMany.mockResolvedValue([]);
      mockPrisma.message.count.mockResolvedValue(0);
      const before = new Date('2026-12-05T00:00:00Z');

      await service.getMessages('conv-1', 'buyer-user', {
        page: 2,
        limit: 20,
        before,
      });

      const args = mockPrisma.message.findMany.mock.calls[0][0];
      expect(args.where).toEqual({
        conversationId: 'conv-1',
        sentAt: { lt: before },
      });
      expect(args.orderBy).toEqual([{ sentAt: 'desc' }, { id: 'desc' }]);
      expect(args.skip).toBe(20);
    });
  });

  describe('sendMessage', () => {
    it('saves the message, bumps the thread and returns both participants', async () => {
      const saved = {
        id: 'm1',
        conversationId: 'conv-1',
        senderId: 'buyer-user',
        body: 'Hello',
        sentAt: new Date(),
        isRead: false,
      };
      mockPrisma.message.create.mockResolvedValue(saved);

      const result = await service.sendMessage('conv-1', 'buyer-user', 'Hello');

      expect(result.message).toBe(saved);
      expect(result.participants).toEqual({
        conversationId: 'conv-1',
        buyerUserId: 'buyer-user',
        agentUserId: 'agent-user',
      });
      expect(mockPrisma.conversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: { updatedAt: expect.any(Date) },
      });
    });
  });

  describe('sendMessage as an agent (FR-004)', () => {
    it('checks that the agent and company are approved', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue({ id: 'agent-1' });
      mockPrisma.message.create.mockResolvedValue({ id: 'm1' });
      await service.sendMessage('conv-1', 'agent-user', 'Hello');
      expect(mockPrisma.agent.findFirst.mock.calls[0][0].where).toEqual({
        userId: 'agent-user',
        verificationState: 'APPROVED',
        company: { verificationState: 'APPROVED' },
      });
    });

    it('refuses an agent who is not approved', async () => {
      mockPrisma.agent.findFirst.mockResolvedValue(null);
      await expect(
        service.sendMessage('conv-1', 'agent-user', 'Hello'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(mockPrisma.message.create).not.toHaveBeenCalled();
    });
  });

  describe('markAsRead', () => {
    it("only marks the other participant's unread messages", async () => {
      mockPrisma.message.updateMany.mockResolvedValue({ count: 4 });

      const { result } = await service.markAsRead('conv-1', 'agent-user');

      expect(mockPrisma.message.updateMany).toHaveBeenCalledWith({
        where: {
          conversationId: 'conv-1',
          isRead: false,
          senderId: { not: 'agent-user' },
        },
        data: { isRead: true },
      });
      expect(result).toEqual({
        conversationId: 'conv-1',
        readerId: 'agent-user',
        updated: 4,
      });
    });
  });
});
