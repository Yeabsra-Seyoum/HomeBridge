import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SendMessageDto {
  @ApiProperty({ example: 'usr_recipient_123' })
  @IsString()
  @IsNotEmpty()
  recipientId: string;

  @ApiPropertyOptional({ example: 'room_12345' })
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiProperty({
    example: 'Hello, is this property still available for viewing?',
  })
  @IsString()
  @IsNotEmpty()
  content: string;
}
