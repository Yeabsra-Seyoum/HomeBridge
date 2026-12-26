import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class StartConversationDto {
  @ApiProperty({ description: 'Agent ID (not the agent user ID)' })
  @IsUUID()
  agentId: string;

  @ApiProperty({ description: 'Published listing the conversation is about' })
  @IsUUID()
  listingId: string;
}
