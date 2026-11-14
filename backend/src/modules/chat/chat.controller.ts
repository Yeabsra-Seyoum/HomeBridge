import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { SendMessageDto } from './dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ActiveUserData } from '../../common/interfaces';

@ApiTags('Chat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('conversations')
  @ApiOperation({ summary: 'Get all active chat conversations for user' })
  getConversations(@CurrentUser() user: ActiveUserData) {
    return this.chatService.getConversations(user);
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Get messages for a conversation' })
  getMessages(
    @Param('id') conversationId: string,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.chatService.getMessages(conversationId, user);
  }

  @Post('messages')
  @ApiOperation({ summary: 'Send a message' })
  sendMessage(
    @Body() sendMessageDto: SendMessageDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.chatService.sendMessage(sendMessageDto, user);
  }
}
