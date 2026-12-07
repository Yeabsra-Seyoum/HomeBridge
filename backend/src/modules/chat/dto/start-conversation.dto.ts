import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class StartConversationDto {
  @ApiProperty({ description: 'Agent ID (not the agent user ID)' })
  @IsUUID()
  agentId: string;

  @ApiPropertyOptional({
    description: 'Approved listing the conversation is about',
  })
  @IsOptional()
  @IsUUID()
  listingId?: string;
}
