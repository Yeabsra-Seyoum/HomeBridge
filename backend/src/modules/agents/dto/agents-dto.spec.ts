import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  ContractState,
  ContractType,
  ListingState,
} from '../../../generated/prisma/client';
import {
  ListAgentListingsQueryDto,
  ListAgentsQueryDto,
  ListMyAgentContractsQueryDto,
  ListMyAgentListingsQueryDto,
} from './index';

describe('Agents DTO validation', () => {
  it('validates ListAgentsQueryDto with optional filters and defaults', async () => {
    const dto = plainToInstance(ListAgentsQueryDto, {
      companyId: '550e8400-e29b-41d4-a716-446655440000',
      search: '  Abebe  ',
      sortBy: 'fullName',
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.search).toBe('Abebe');
    expect(dto.sortBy).toBe('fullName');
  });

  it('rejects invalid companyId and sortBy on ListAgentsQueryDto', async () => {
    const dto = plainToInstance(ListAgentsQueryDto, {
      companyId: 'not-a-uuid',
      sortBy: 'invalidField',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });

  it('validates ListAgentListingsQueryDto sort fields', async () => {
    const valid = plainToInstance(ListAgentListingsQueryDto, {
      sortBy: 'totalPrice',
    });
    expect(await validate(valid)).toHaveLength(0);

    const invalid = plainToInstance(ListAgentListingsQueryDto, {
      sortBy: 'unknown',
    });
    expect((await validate(invalid)).length).toBeGreaterThan(0);
  });

  it('validates ListMyAgentListingsQueryDto state and search', async () => {
    const dto = plainToInstance(ListMyAgentListingsQueryDto, {
      state: ListingState.PENDING_REVIEW,
      search: '  Bole  ',
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.search).toBe('Bole');
    expect(dto.state).toBe(ListingState.PENDING_REVIEW);
  });

  it('validates ListMyAgentContractsQueryDto state and type', async () => {
    const dto = plainToInstance(ListMyAgentContractsQueryDto, {
      state: ContractState.AWAITING_SIGNATURES,
      type: ContractType.RESERVATION,
      sortBy: 'updatedAt',
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});
