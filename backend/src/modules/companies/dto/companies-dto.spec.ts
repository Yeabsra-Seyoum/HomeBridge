import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { VerificationState } from '../../../generated/prisma/enums';
import {
  ListCompaniesQueryDto,
  ListCompanyAgentsQueryDto,
  ListCompanyListingsQueryDto,
  UpdateAgentStatusDto,
} from './index';

describe('Companies DTOs validation', () => {
  it('validates ListCompaniesQueryDto and trims search', async () => {
    const dto = plainToInstance(ListCompaniesQueryDto, {
      search: '  Addis  ',
      sortBy: 'legalName',
      page: '2',
      limit: '20',
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.search).toBe('Addis');
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(20);
  });

  it('rejects unsupported sortBy on ListCompanyListingsQueryDto', async () => {
    const dto = plainToInstance(ListCompanyListingsQueryDto, {
      sortBy: 'passwordHash',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('validates ListCompanyAgentsQueryDto verificationState enum', async () => {
    const validDto = plainToInstance(ListCompanyAgentsQueryDto, {
      verificationState: VerificationState.PENDING,
    });
    expect(await validate(validDto)).toHaveLength(0);

    const invalidDto = plainToInstance(ListCompanyAgentsQueryDto, {
      verificationState: 'UNKNOWN',
    });
    expect((await validate(invalidDto)).length).toBeGreaterThan(0);
  });

  it('allows only APPROVED or REJECTED in UpdateAgentStatusDto', async () => {
    const approvedDto = plainToInstance(UpdateAgentStatusDto, {
      status: VerificationState.APPROVED,
      reason: '  Verified  ',
    });
    expect(await validate(approvedDto)).toHaveLength(0);
    expect(approvedDto.reason).toBe('Verified');

    const pendingDto = plainToInstance(UpdateAgentStatusDto, {
      status: VerificationState.PENDING,
    });
    expect((await validate(pendingDto)).length).toBeGreaterThan(0);
  });
});
