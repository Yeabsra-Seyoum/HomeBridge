import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { PrismaService } from '../../../database/prisma.service';
import { TokenRevocationService } from '../../auth/token-revocation.service';
import { ChatService } from '../chat.service';
import { ChatGateway } from './chat.gateway';
import { WsAuthService } from './ws-auth.service';

const createClient = (overrides: Record<string, unknown> = {}) => {
  const roomEmit = jest.fn();
  return {
    id: 'socket-1',
    data: {} as Record<string, unknown>,
    rooms: new Set<string>(),
    handshake: { auth: {}, headers: {} },
    join: jest.fn(async function (this: { rooms: Set<string> }, room) {
      this.rooms.add(room);
    }),
    leave: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
    to: jest.fn(() => ({ emit: roomEmit })),
    roomEmit,
    ...overrides,
  };
};

describe('ChatGateway', () => {
  let gateway: ChatGateway;
  const chatService = {
    getParticipants: jest.fn(),
    sendMessage: jest.fn(),
  };
  const wsAuth = { authenticate: jest.fn() };
  const serverEmit = jest.fn();
  const server = { to: jest.fn(() => ({ emit: serverEmit })) };

  const user = { id: 'buyer-user', email: 'b@test.et', role: 'BUYER' };
  const participants = {
    conversationId: 'conv-1',
    buyerUserId: 'buyer-user',
    agentUserId: 'agent-user',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    gateway = new ChatGateway(
      chatService as unknown as ChatService,
      wsAuth as unknown as WsAuthService,
    );
    gateway.server = server as never;
  });

  describe('handleConnection', () => {
    it('stores the user and joins their personal room', async () => {
      wsAuth.authenticate.mockResolvedValue(user);
      const client = createClient();

      await gateway.handleConnection(client as unknown as Socket);

      expect(client.data.user).toEqual(user);
      expect(client.join).toHaveBeenCalledWith('user:buyer-user');
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('emits an exception and disconnects when auth fails', async () => {
      wsAuth.authenticate.mockRejectedValue(
        new UnauthorizedException('Missing access token'),
      );
      const client = createClient();

      await gateway.handleConnection(client as unknown as Socket);

      expect(client.emit).toHaveBeenCalledWith('exception', {
        status: 'error',
        statusCode: 401,
        message: 'Missing access token',
      });
      expect(client.disconnect).toHaveBeenCalledWith(true);
    });
  });

  it('only joins a conversation room after the participant check', async () => {
    const client = createClient({ data: { user } });
    chatService.getParticipants.mockRejectedValue(new NotFoundException());

    await expect(
      gateway.joinRoom(client as unknown as Socket, {
        conversationId: 'conv-1',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(client.join).not.toHaveBeenCalled();

    chatService.getParticipants.mockResolvedValue(participants);
    await expect(
      gateway.joinRoom(client as unknown as Socket, {
        conversationId: 'conv-1',
      }),
    ).resolves.toEqual({ conversationId: 'conv-1', joined: true });
    expect(client.join).toHaveBeenCalledWith('conversation:conv-1');
  });

  it('rejects events from sockets that are not authenticated yet', async () => {
    const client = createClient();
    await expect(
      gateway.sendMessage(client as unknown as Socket, {
        conversationId: 'conv-1',
        body: 'hi',
      }),
    ).rejects.toBeInstanceOf(WsException);
  });

  it('sends a message and pushes newMessage to both participants', async () => {
    const message = { id: 'm1', body: 'hi' };
    chatService.sendMessage.mockResolvedValue({ message, participants });
    const client = createClient({ data: { user } });

    const ack = await gateway.sendMessage(client as unknown as Socket, {
      conversationId: 'conv-1',
      body: 'hi',
    });

    expect(ack).toBe(message);
    expect(chatService.sendMessage).toHaveBeenCalledWith(
      'conv-1',
      'buyer-user',
      'hi',
    );
    expect(server.to).toHaveBeenCalledWith([
      'user:buyer-user',
      'user:agent-user',
    ]);
    expect(serverEmit).toHaveBeenCalledWith('newMessage', message);
  });

  describe('typing', () => {
    it('broadcasts to the rest of the room', () => {
      const client = createClient({ data: { user } });
      client.rooms.add('conversation:conv-1');

      gateway.typing(client as unknown as Socket, {
        conversationId: 'conv-1',
        isTyping: true,
      });

      expect(client.to).toHaveBeenCalledWith('conversation:conv-1');
      expect(client.roomEmit).toHaveBeenCalledWith('userTyping', {
        conversationId: 'conv-1',
        userId: 'buyer-user',
        isTyping: true,
      });
    });

    it('requires joining the room first', () => {
      const client = createClient({ data: { user } });
      expect(() =>
        gateway.typing(client as unknown as Socket, {
          conversationId: 'conv-1',
          isTyping: true,
        }),
      ).toThrow(WsException);
    });
  });
});

describe('WsAuthService', () => {
  const secret = 'test-secret';
  const jwtService = new JwtService();
  const config = { get: jest.fn(() => secret) };
  const prisma = { user: { findFirst: jest.fn() } };
  let revocation: TokenRevocationService;
  let service: WsAuthService;

  const sign = (payload: Record<string, unknown>) =>
    jwtService.sign(payload, { secret });
  const socketWith = (handshake: Record<string, unknown>) =>
    ({ handshake: { auth: {}, headers: {}, ...handshake } }) as Socket;

  beforeEach(() => {
    jest.clearAllMocks();
    revocation = new TokenRevocationService();
    service = new WsAuthService(
      jwtService,
      config as unknown as ConfigService,
      prisma as unknown as PrismaService,
      revocation,
    );
    prisma.user.findFirst.mockResolvedValue({
      id: 'u1',
      email: 'u@test.et',
      role: 'BUYER',
    });
  });

  it('accepts an access token from auth.token or the Authorization header', async () => {
    const token = sign({ sub: 'u1', type: 'access', jti: 'j1' });

    await expect(
      service.authenticate(socketWith({ auth: { token } })),
    ).resolves.toMatchObject({ id: 'u1', role: 'BUYER' });
    await expect(
      service.authenticate(
        socketWith({ headers: { authorization: `Bearer ${token}` } }),
      ),
    ).resolves.toMatchObject({ id: 'u1' });

    expect(prisma.user.findFirst.mock.calls[0][0].where).toEqual({
      id: 'u1',
      deletedAt: null,
    });
  });

  it.each([
    ['no token', () => socketWith({})],
    [
      'a refresh token',
      () =>
        socketWith({ auth: { token: sign({ sub: 'u1', type: 'refresh' }) } }),
    ],
    [
      'a token signed with another secret',
      () =>
        socketWith({
          auth: { token: jwtService.sign({ sub: 'u1' }, { secret: 'other' }) },
        }),
    ],
  ])('rejects %s', async (_label, makeSocket) => {
    await expect(service.authenticate(makeSocket())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects revoked tokens and deactivated users', async () => {
    const token = sign({ sub: 'u1', type: 'access', jti: 'gone' });
    revocation.revoke('gone');
    await expect(
      service.authenticate(socketWith({ auth: { token } })),
    ).rejects.toThrow('revoked');

    prisma.user.findFirst.mockResolvedValue(null);
    await expect(
      service.authenticate(
        socketWith({ auth: { token: sign({ sub: 'u1', type: 'access' }) } }),
      ),
    ).rejects.toThrow('no longer exists');
  });
});
