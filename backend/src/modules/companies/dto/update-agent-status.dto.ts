import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { VerificationState } from '../../../generated/prisma/enums';

export const AGENT_DECISION_STATES = [
  VerificationState.APPROVED,
  VerificationState.REJECTED,
] as const;

export type AgentDecisionState = (typeof AGENT_DECISION_STATES)[number];

export class UpdateAgentStatusDto {
  @ApiProperty({
    enum: AGENT_DECISION_STATES,
    example: VerificationState.APPROVED,
  })
  @IsNotEmpty()
  @IsIn(AGENT_DECISION_STATES)
  status: AgentDecisionState;

  @ApiPropertyOptional({
    example: 'License verification completed',
    maxLength: 500,
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  reason?: string;
}
