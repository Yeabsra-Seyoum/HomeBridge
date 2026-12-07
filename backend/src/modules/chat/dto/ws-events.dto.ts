import { IsBoolean, IsUUID } from 'class-validator';
import { SendMessageDto } from './send-message.dto';

/** Payload for the joinRoom / leaveRoom socket events. */
export class ConversationRoomDto {
  @IsUUID()
  conversationId: string;
}

/** Payload for the sendMessage socket event. */
export class WsSendMessageDto extends SendMessageDto {
  @IsUUID()
  conversationId: string;
}

/** Payload for the typing socket event. */
export class TypingDto {
  @IsUUID()
  conversationId: string;

  @IsBoolean()
  isTyping: boolean;
}
