import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SubmitVerificationDto } from '../../verification/dto';
import { UploadMediaDto } from '../../media/dto';
import {
  AdminCompaniesQueryDto,
  AdminListingsQueryDto,
  AuditLogQueryDto,
  ReviewListingDto,
  VerifyCompanyDto,
} from '.';

const check = async <T extends object>(
  cls: new () => T,
  plain: Record<string, unknown>,
) => {
  const dto = plainToInstance(cls, plain, { enableImplicitConversion: true });
  const errors = await validate(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return { dto, fields: errors.map((e) => e.property) };
};

describe('admin & moderation DTOs', () => {
  describe('VerifyCompanyDto', () => {
    it('accepts an approval without a reason', async () => {
      expect(
        (await check(VerifyCompanyDto, { state: 'APPROVED' })).fields,
      ).toEqual([]);
    });

    it('requires a non-blank reason to reject', async () => {
      expect(
        (await check(VerifyCompanyDto, { state: 'REJECTED' })).fields,
      ).toEqual(['reason']);
      expect(
        (await check(VerifyCompanyDto, { state: 'REJECTED', reason: '   ' }))
          .fields,
      ).toEqual(['reason']);
    });

    it('only allows APPROVED or REJECTED', async () => {
      expect(
        (await check(VerifyCompanyDto, { state: 'PENDING' })).fields,
      ).toEqual(['state']);
    });
  });

  it('ReviewListingDto requires rejectionReason to reject', async () => {
    expect(
      (await check(ReviewListingDto, { state: 'REJECTED' })).fields,
    ).toEqual(['rejectionReason']);
    expect(
      (
        await check(ReviewListingDto, {
          state: 'REJECTED',
          rejectionReason: 'Bad',
        })
      ).fields,
    ).toEqual([]);
  });

  it('queue queries default to the pending state', async () => {
    expect(
      (await check(AdminCompaniesQueryDto, {})).dto.verificationState,
    ).toBe('PENDING');
    expect((await check(AdminListingsQueryDto, {})).dto.state).toBe(
      'PENDING_REVIEW',
    );
  });

  describe('AuditLogQueryDto', () => {
    it('turns a bare toDate into the end of that day', async () => {
      const { dto, fields } = await check(AuditLogQueryDto, {
        fromDate: '2026-12-01',
        toDate: '2026-12-31',
      });
      expect(fields).toEqual([]);
      expect(dto.fromDate?.toISOString()).toBe('2026-12-01T00:00:00.000Z');
      expect(dto.toDate?.toISOString()).toBe('2026-12-31T23:59:59.999Z');
    });

    it('rejects bad dates and non-UUID ids', async () => {
      const { fields } = await check(AuditLogQueryDto, {
        fromDate: 'yesterday',
        actorId: 'abc',
      });
      expect(fields.sort()).toEqual(['actorId', 'fromDate']);
    });
  });

  it('SubmitVerificationDto needs an asset id and trims the registration number', async () => {
    const { dto, fields } = await check(SubmitVerificationDto, {
      proofDocumentRef: '6f1c2a54-8d3e-4b7a-9c11-2f0e5d7a9b31',
      registrationNumber: '  TIN-1  ',
    });
    expect(fields).toEqual([]);
    expect(dto.registrationNumber).toBe('TIN-1');

    expect(
      (
        await check(SubmitVerificationDto, {
          proofDocumentRef: 'uploads/proof.pdf',
          registrationNumber: '',
        })
      ).fields.sort(),
    ).toEqual(['proofDocumentRef', 'registrationNumber']);
  });

  it('UploadMediaDto only accepts known categories', async () => {
    expect(
      (await check(UploadMediaDto, { category: 'PROOF_DOC' })).fields,
    ).toEqual([]);
    expect(
      (await check(UploadMediaDto, { category: 'AVATAR' })).fields,
    ).toEqual(['category']);
  });
});
