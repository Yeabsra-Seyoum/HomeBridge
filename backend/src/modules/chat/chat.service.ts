import { Injectable } from '@nestjs/common';
import { SendMessageDto } from './dto';
import { ActiveUserData } from '../../common/interfaces';

@Injectable()
export class ChatService {
  async getConversations(user: ActiveUserData) {
    return [
      {
        id: 'conv_1',
        participantId: 'usr_agent_1',
        participantName: 'Sarah Jenkins',
        lastMessage: 'Let me know what time works best for you.',
        unreadCount: 1,
        updatedAt: new Date(),
      },
    ];
  }

  async getMessages(conversationId: string, user: ActiveUserData) {
    return [
      {
        id: 'msg_1',
        conversationId,
        senderId: 'usr_agent_1',
        content: 'Hi! Let me know if you would like to schedule a tour.',
        createdAt: new Date(),
      },
    ];
  }

  async sendMessage(sendMessageDto: SendMessageDto, user: ActiveUserData) {
    return {
      id: 'msg_' + Date.now(),
      senderId: user.id,
      ...sendMessageDto,
      createdAt: new Date(),
    };
  }
}
