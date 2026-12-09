import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { PrismaService } from '../../database/prisma.service';
import { MediaService } from '../media/media.service';
import { VerificationService } from './verification.service';

describe('VerificationService', () => {
  let service: VerificationService;

  const mockPrisma = {
    company: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    agent: { findUnique: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn(),
  };
  const mediaService = { getOwnedAsset: jest.fn() };

  const companyUser = {
    id: 'company-user',
    email: 'c@test.et',
    role: Role.COMPANY,
  };
  const dto = {
    proofDocumentRef: '6f1c2a54-8d3e-4b7a-9c11-2f0e5d7a9b31',
    registrationNumber: 'TIN-1',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new VerificationService(
      mockPrisma as unknown as PrismaService,
      mediaService as unknown as MediaService,
    );
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );
    mockPrisma.company.findFirst.mockResolvedValue(null);
    mediaService.getOwnedAsset.mockResolvedValue({ id: dto.proofDocumentRef });
  });

  describe('submit', () => {
    it('resubmits a rejected company: back to PENDING, decision cleared, audited', async () => {
      mockPrisma.company.findUnique
        .mockResolvedValueOnce({ id: 'co-1', verificationState: 'REJECTED' })
        .mockResolvedValueOnce({
          id: 'co-1',
          legalName: 'Acme',
          registrationNumber: 'TIN-1',
          proofDocumentRef: dto.proofDocumentRef,
          verificationState: 'PENDING',
          decisionReason: null,
          decidedAt: null,
        });

      const result = await service.submit(dto, companyUser);

      expect(mediaService.getOwnedAsset).toHaveBeenCalledWith(
        dto.proofDocumentRef,
        'company-user',
        'PROOF_DOC',
      );
      expect(mockPrisma.company.update).toHaveBeenCalledWith({
        where: { id: 'co-1' },
        data: {
          proofDocumentRef: dto.proofDocumentRef,
          registrationNumber: 'TIN-1',
          verificationState: 'PENDING',
          decisionReason: null,
          decidedBy: null,
          decidedAt: null,
        },
      });
      expect(mockPrisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
        entityType: 'Company',
        entityId: 'co-1',
        action: 'COMPANY_VERIFICATION_SUBMITTED',
        previousStatus: 'REJECTED',
        newStatus: 'PENDING',
      });
      expect(result.verificationState).toBe('PENDING');
    });

    it('refuses once the company is already approved', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        id: 'co-1',
        verificationState: 'APPROVED',
      });
      await expect(service.submit(dto, companyUser)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(mockPrisma.company.update).not.toHaveBeenCalled();
    });

    it('requires a proof document the company uploaded itself', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        id: 'co-1',
        verificationState: 'PENDING',
      });
      mediaService.getOwnedAsset.mockRejectedValue(new BadRequestException());
      await expect(service.submit(dto, companyUser)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(mockPrisma.company.update).not.toHaveBeenCalled();
    });

    it('rejects a registration number used by another company', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        id: 'co-1',
        verificationState: 'PENDING',
      });
      mockPrisma.company.findFirst.mockResolvedValue({ id: 'co-2' });
      await expect(service.submit(dto, companyUser)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(mockPrisma.company.findFirst.mock.calls[0][0].where).toEqual({
        registrationNumber: 'TIN-1',
        id: { not: 'co-1' },
      });
    });

    it('403s for an account without a company profile', async () => {
      mockPrisma.company.findUnique.mockResolvedValue(null);
      await expect(service.submit(dto, companyUser)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });

  describe('getStatus', () => {
    it('shows an agent their company approval', async () => {
      mockPrisma.agent.findUnique.mockResolvedValue({
        verificationState: 'PENDING',
        decisionReason: null,
        decidedAt: null,
        company: {
          id: 'co-1',
          legalName: 'Acme',
          verificationState: 'APPROVED',
        },
      });

      await expect(
        service.getStatus({ id: 'a', email: 'a@test.et', role: Role.AGENT }),
      ).resolves.toMatchObject({
        verificationRequired: true,
        verificationState: 'PENDING',
        company: { legalName: 'Acme' },
      });
    });

    it.each([Role.BUYER, Role.ADMIN])(
      'reports that %s accounts need no verification',
      async (role) => {
        await expect(
          service.getStatus({ id: 'u', email: 'u@test.et', role }),
        ).resolves.toEqual({
          role,
          verificationRequired: false,
          verificationState: null,
          decisionReason: null,
          decidedAt: null,
        });
      },
    );
  });
});
