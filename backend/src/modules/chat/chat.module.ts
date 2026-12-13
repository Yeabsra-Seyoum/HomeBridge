import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ChatGateway } from './gateways/chat.gateway';
import { WsAuthService } from './gateways/ws-auth.service';

@Module({
  // AuthModule provides JwtService and TokenRevocationService for sockets
  imports: [AuthModule],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway, WsAuthService],
  exports: [ChatService],
})
export class ChatModule {}
