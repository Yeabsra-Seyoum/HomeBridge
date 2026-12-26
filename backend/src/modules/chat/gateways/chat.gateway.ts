import {
  Logger,
  UnauthorizedException,
  UseFilters,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Public } from '../../../common/decorators/public.decorator';
import { ActiveUserData } from '../../../common/interfaces';
import {
  ChatService,
  ConversationParticipants,
  MessageResponse,
} from '../chat.service';
import { ConversationRoomDto, TypingDto, WsSendMessageDto } from '../dto';
import { WsAuthService } from './ws-auth.service';
import { WsExceptionFilter } from './ws-exception.filter';

export const userRoom = (userId: string) => `user:${userId}`;
export const conversationRoom = (conversationId: string) =>
  `conversation:${conversationId}`;

/**
 * Real-time chat on the `/chat` namespace.
 *
 * Connect:  io(`${API_URL}/chat`, { auth: { token: accessToken } })
 *
 * Client events (each returns an acknowledgement):
 *   joinRoom    { conversationId }            -> subscribe to typing events
 *   leaveRoom   { conversationId }
 *   sendMessage { conversationId, body }      -> the saved message
 *   typing      { conversationId, isTyping }  (must have joined the room)
 *
 * Server events:
 *   ready        { userId }   -> authenticated; the socket can now send
 *   newMessage   message      -> both participants, on every device
 *   messageRead  { conversationId, readerId, updated } -> both participants
 *   userTyping   { conversationId, userId, isTyping }  -> others in the room
 *   exception    { status, statusCode, message }       -> on errors
 */
// Global JWT/roles guards expect HTTP requests; sockets are authenticated
// once in handleConnection instead.
@Public()
@UseFilters(new WsExceptionFilter())
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
// ChatIoAdapter limits which websites may connect
@WebSocketGateway({ namespace: 'chat' })
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly chatService: ChatService,
    private readonly wsAuthService: WsAuthService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const user = await this.wsAuthService.authenticate(client);
      client.data.user = user;
      // Personal room: receives new messages and read receipts for every
      // conversation, so unread badges update without joining each room
      await client.join(userRoom(user.id));
      // "connect" fires in the browser before the token has been checked
      client.emit('ready', { userId: user.id });
    } catch (error) {
      const message =
        error instanceof UnauthorizedException
          ? error.message
          : 'Authentication failed';
      client.emit('exception', { status: 'error', statusCode: 401, message });
      client.disconnect(true);
      this.logger.debug(`Rejected socket ${client.id}: ${message}`);
    }
  }

  @SubscribeMessage('joinRoom')
  async joinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: ConversationRoomDto,
  ) {
    const user = this.getUser(client);
    await this.chatService.getParticipants(dto.conversationId, user.id);
    await client.join(conversationRoom(dto.conversationId));
    return { conversationId: dto.conversationId, joined: true };
  }

  @SubscribeMessage('leaveRoom')
  async leaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: ConversationRoomDto,
  ) {
    this.getUser(client);
    await client.leave(conversationRoom(dto.conversationId));
    return { conversationId: dto.conversationId, joined: false };
  }

  @SubscribeMessage('sendMessage')
  async sendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: WsSendMessageDto,
  ): Promise<MessageResponse> {
    const user = this.getUser(client);
    const { message, participants } = await this.chatService.sendMessage(
      dto.conversationId,
      user.id,
      dto.body,
    );
    this.emitNewMessage(participants, message);
    return message;
  }

  @SubscribeMessage('typing')
  typing(@ConnectedSocket() client: Socket, @MessageBody() dto: TypingDto) {
    const user = this.getUser(client);
    const room = conversationRoom(dto.conversationId);

    // Joining already checked that the user belongs to the conversation
    if (!client.rooms.has(room)) {
      throw new WsException('Join the conversation before sending typing');
    }

    client.to(room).emit('userTyping', {
      conversationId: dto.conversationId,
      userId: user.id,
      isTyping: dto.isTyping,
    });
    return { ok: true };
  }

  /** Used by the REST fallback as well as the socket handler. */
  emitNewMessage(
    participants: ConversationParticipants,
    message: MessageResponse,
  ) {
    this.emitToParticipants(participants, 'newMessage', message);
  }

  emitMessageRead(
    participants: ConversationParticipants,
    payload: { conversationId: string; readerId: string; updated: number },
  ) {
    this.emitToParticipants(participants, 'messageRead', payload);
  }

  private emitToParticipants(
    participants: ConversationParticipants,
    event: string,
    payload: unknown,
  ) {
    // server is only set once the gateway is listening
    this.server
      ?.to([
        userRoom(participants.buyerUserId),
        userRoom(participants.agentUserId),
      ])
      .emit(event, payload);
  }

  private getUser(client: Socket): ActiveUserData {
    const user = client.data?.user as ActiveUserData | undefined;
    if (!user) {
      // Message arrived before the connection finished authenticating
      throw new WsException('Not authenticated');
    }
    return user;
  }
}
