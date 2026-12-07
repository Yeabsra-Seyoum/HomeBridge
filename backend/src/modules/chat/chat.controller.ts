import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { ChatService } from './chat.service';
import {
  ConversationsQueryDto,
  MessagesQueryDto,
  SendMessageDto,
  StartConversationDto,
} from './dto';
import { ChatGateway } from './gateways/chat.gateway';

const uuid = new ParseUUIDPipe();

// JwtAuthGuard and RolesGuard are registered globally in AppModule.
// "Participant" routes return 404 to anyone outside the conversation.
@ApiTags('Chat')
@ApiBearerAuth('JWT-auth')
@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly chatGateway: ChatGateway,
  ) {}

  @Get('conversations')
  @ApiOperation({
    summary: 'List your conversations',
    description:
      'Most recent activity first, with the last message and your unread count.',
  })
  getConversations(
    @CurrentUser() user: ActiveUserData,
    @Query() query: ConversationsQueryDto,
  ) {
    return this.chatService.getConversations(user.id, query);
  }

  @Post('conversations')
  @Roles(Role.BUYER)
  @ApiOperation({
    summary: 'Start a conversation with an agent',
    description:
      'Returns the existing conversation if one already exists for the same agent and listing.',
  })
  startConversation(
    @CurrentUser() user: ActiveUserData,
    @Body() dto: StartConversationDto,
  ) {
    return this.chatService.startConversation(user.id, dto);
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Message history (newest first)' })
  getMessages(
    @Param('id', uuid) id: string,
    @CurrentUser() user: ActiveUserData,
    @Query() query: MessagesQueryDto,
  ) {
    return this.chatService.getMessages(id, user.id, query);
  }

  @Post('conversations/:id/messages')
  @ApiOperation({
    summary: 'Send a message (REST fallback)',
    description: 'Also pushed to both participants as a newMessage event.',
  })
  async sendMessage(
    @Param('id', uuid) id: string,
    @CurrentUser() user: ActiveUserData,
    @Body() dto: SendMessageDto,
  ) {
    const { message, participants } = await this.chatService.sendMessage(
      id,
      user.id,
      dto.body,
    );
    this.chatGateway.emitNewMessage(participants, message);
    return message;
  }

  @Patch('conversations/:id/read')
  @ApiOperation({
    summary: 'Mark the other participant’s messages as read',
    description: 'Also pushed to both participants as a messageRead event.',
  })
  async markAsRead(
    @Param('id', uuid) id: string,
    @CurrentUser() user: ActiveUserData,
  ) {
    const { result, participants } = await this.chatService.markAsRead(
      id,
      user.id,
    );
    this.chatGateway.emitMessageRead(participants, result);
    return result;
  }
}
