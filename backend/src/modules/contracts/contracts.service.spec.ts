import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { PrismaService } from '../../database/prisma.service';
import {
  ContractState,
  ContractType,
  ListingState,
  Prisma,
} from '../../generated/prisma/client';
import { ContractPdfService } from './contract-pdf.service';
import { ContractsService } from './contracts.service';

describe('ContractsService', () => {
  let service: ContractsService;

  const mockPrisma = {
    listing: { findFirst: jest.fn() },
    user: { findFirst: jest.fn() },
    agent: { findUnique: jest.fn() },
    company: { findUnique: jest.fn() },
    contract: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    contractSignature: { create: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn(),
  };

  const mockPdfService = {
    generateAndStore: jest.fn(),
    readAndVerify: jest.fn(),
  };

  const agentUser: ActiveUserData = {
    id: 'agent-user-1',
    email: 'agent@test.et',
    role: Role.AGENT,
  };
  const buyerUser: ActiveUserData = {
    id: 'buyer-user-1',
    email: 'buyer@test.et',
    role: Role.BUYER,
  };
  const otherBuyer: ActiveUserData = {
    id: 'buyer-other',
    email: 'other@test.et',
    role: Role.BUYER,
  };

  const makeContract = (overrides: Record<string, unknown> = {}) => ({
    id: 'ctr-1',
    type: ContractType.RESERVATION,
    listingId: 'lst-1',
    buyerId: 'buyer-user-1',
    agentId: 'agent-1',
    companyId: 'cmp-1',
    agreedPrice: new Prisma.Decimal('6000000.00'),
    terms: 'Standard reservation agreement terms.',
    state: ContractState.DRAFT,
    pdfRef: null,
    pdfHash: null,
    createdAt: new Date('2026-12-08T08:00:00Z'),
    updatedAt: new Date('2026-12-08T08:00:00Z'),
    signedAt: null,
    listing: {
      id: 'lst-1',
      title: 'Bole Apartment',
      propertyType: 'APARTMENT',
      city: 'Addis Ababa',
      subCity: 'Bole',
      areaOrAddress: 'Near Airport',
      sizeM2: new Prisma.Decimal('120.00'),
      totalPrice: new Prisma.Decimal('6000000.00'),
      currency: 'ETB',
      state: ListingState.APPROVED,
    },
    buyer: {
      id: 'buyer-user-1',
      fullName: 'Abebe Bikila',
      email: 'buyer@test.et',
      phone: '+251911223344',
    },
    agent: {
      id: 'agent-1',
      userId: 'agent-user-1',
      verificationState: 'APPROVED',
      user: {
        id: 'agent-user-1',
        fullName: 'Sara Tadesse',
        email: 'agent@test.et',
        phone: '+251922334455',
      },
    },
    company: {
      id: 'cmp-1',
      userId: 'company-user-1',
      legalName: 'Addis Prime PLC',
      registrationNumber: 'TIN-123',
      address: 'Bole',
      contactEmail: 'info@addisprime.et',
      contactPhone: '+251933445566',
    },
    signatures: [],
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ContractsService(
      mockPrisma as unknown as PrismaService,
      mockPdfService as unknown as ContractPdfService,
    );
    mockPrisma.$transaction.mockImplementation((arg: unknown) =>
      typeof arg === 'function'
        ? (arg as (tx: typeof mockPrisma) => Promise<unknown>)(mockPrisma)
        : Promise.all(arg as Promise<unknown>[]),
    );
  });

  describe('create & update & requestSignatures', () => {
    it('drafts a contract for an assigned agent and logs audit entry', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue({
        id: 'lst-1',
        agentId: 'agent-1',
        companyId: 'cmp-1',
      });
      mockPrisma.agent.findUnique.mockResolvedValue({ id: 'agent-1' });
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'buyer-user-1',
        role: Role.BUYER,
      });
      mockPrisma.contract.create.mockResolvedValue(makeContract());
      mockPrisma.auditLog.create.mockResolvedValue({ id: 'aud-1' });

      const result = await service.create(
        {
          type: ContractType.RESERVATION,
          listingId: 'lst-1',
          buyerId: 'buyer-user-1',
          agreedPrice: 6000000,
          terms: 'Standard reservation agreement terms.',
        },
        agentUser,
      );

      expect(result.state).toBe(ContractState.DRAFT);
      expect(result.agreedPrice).toBe(6000000);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'CONTRACT_DRAFTED' }),
        }),
      );
    });

    it('forbids updating a contract that is not in DRAFT state', async () => {
      mockPrisma.contract.findUnique.mockResolvedValue(
        makeContract({ state: ContractState.AWAITING_SIGNATURES }),
      );

      await expect(
        service.update('ctr-1', { terms: 'Updated terms text' }, agentUser),
      ).rejects.toThrow(BadRequestException);
    });

    it('transitions DRAFT -> AWAITING_SIGNATURES on requestSignatures', async () => {
      mockPrisma.contract.findUnique.mockResolvedValue(
        makeContract({ state: ContractState.DRAFT }),
      );
      mockPrisma.contract.update.mockResolvedValue(
        makeContract({ state: ContractState.AWAITING_SIGNATURES }),
      );
      mockPrisma.auditLog.create.mockResolvedValue({ id: 'aud-2' });

      const result = await service.requestSignatures('ctr-1', agentUser);

      expect(result.state).toBe(ContractState.AWAITING_SIGNATURES);
    });
  });

  describe('sign & getSignedPdf', () => {
    it('blocks non-participants from signing or viewing', async () => {
      mockPrisma.contract.findUnique.mockResolvedValue(
        makeContract({ state: ContractState.AWAITING_SIGNATURES }),
      );

      await expect(
        service.sign('ctr-1', { signatureImageRef: 'sig.png' }, otherBuyer),
      ).rejects.toThrow(ForbiddenException);
    });

    it('marks contract as partially signed after first signature', async () => {
      mockPrisma.contract.findUnique
        .mockResolvedValueOnce(
          makeContract({ state: ContractState.AWAITING_SIGNATURES }),
        )
        .mockResolvedValueOnce(
          makeContract({
            state: ContractState.AWAITING_SIGNATURES,
            signatures: [
              {
                id: 'sig-1',
                signerId: 'buyer-user-1',
                signatureImageRef: 'buyer.png',
                signedAt: new Date(),
                signer: {
                  id: 'buyer-user-1',
                  fullName: 'Abebe Bikila',
                  role: Role.BUYER,
                },
              },
            ],
          }),
        );
      mockPrisma.contractSignature.create.mockResolvedValue({ id: 'sig-1' });
      mockPrisma.auditLog.create.mockResolvedValue({ id: 'aud-3' });

      const result = await service.sign(
        'ctr-1',
        { signatureImageRef: 'buyer.png' },
        buyerUser,
      );

      expect(result.state).toBe(ContractState.AWAITING_SIGNATURES);
      expect(result.signatureStatus.buyerSigned).toBe(true);
      expect(result.signatureStatus.agentSigned).toBe(false);
      expect(result.signatureStatus.isPartiallySigned).toBe(true);
      expect(mockPdfService.generateAndStore).not.toHaveBeenCalled();
    });

    it('generates PDF with SHA-256 hash and moves to SIGNED on second signature', async () => {
      const bothSignatures = [
        {
          id: 'sig-1',
          signerId: 'buyer-user-1',
          signatureImageRef: 'buyer.png',
          signedAt: new Date('2026-12-08T09:50:00Z'),
          signer: {
            id: 'buyer-user-1',
            fullName: 'Abebe Bikila',
            role: Role.BUYER,
          },
        },
        {
          id: 'sig-2',
          signerId: 'agent-user-1',
          signatureImageRef: 'agent.png',
          signedAt: new Date('2026-12-08T10:00:00Z'),
          signer: {
            id: 'agent-user-1',
            fullName: 'Sara Tadesse',
            role: Role.AGENT,
          },
        },
      ];

      mockPrisma.contract.findUnique
        .mockResolvedValueOnce(
          makeContract({
            state: ContractState.AWAITING_SIGNATURES,
            signatures: [bothSignatures[0]],
          }),
        )
        .mockResolvedValueOnce(
          makeContract({
            state: ContractState.AWAITING_SIGNATURES,
            signatures: bothSignatures,
          }),
        );
      mockPrisma.contractSignature.create.mockResolvedValue({ id: 'sig-2' });
      mockPdfService.generateAndStore.mockResolvedValue({
        pdfRef: 'contracts/ctr-1.pdf',
        pdfHash: 'abc123hash',
        buffer: Buffer.from('%PDF'),
      });
      mockPrisma.contract.update.mockResolvedValue(
        makeContract({
          state: ContractState.SIGNED,
          pdfRef: 'contracts/ctr-1.pdf',
          pdfHash: 'abc123hash',
          signedAt: new Date('2026-12-08T10:00:00Z'),
          signatures: bothSignatures,
        }),
      );
      mockPrisma.auditLog.create.mockResolvedValue({ id: 'aud-4' });

      const result = await service.sign(
        'ctr-1',
        { signatureImageRef: 'agent.png' },
        agentUser,
      );

      expect(mockPdfService.generateAndStore).toHaveBeenCalledTimes(1);
      expect(result.state).toBe(ContractState.SIGNED);
      expect(result.pdfHash).toBe('abc123hash');
      expect(result.signatureStatus.isPartiallySigned).toBe(false);
    });

    it('rejects duplicate signature by the same signer', async () => {
      mockPrisma.contract.findUnique.mockResolvedValue(
        makeContract({
          state: ContractState.AWAITING_SIGNATURES,
          signatures: [
            {
              id: 'sig-1',
              signerId: 'buyer-user-1',
              signatureImageRef: 'buyer.png',
              signedAt: new Date(),
              signer: {
                id: 'buyer-user-1',
                fullName: 'Abebe Bikila',
                role: Role.BUYER,
              },
            },
          ],
        }),
      );

      await expect(
        service.sign('ctr-1', { signatureImageRef: 'buyer.png' }, buyerUser),
      ).rejects.toThrow(ConflictException);
    });

    it('returns verified PDF buffer for signed contract', async () => {
      mockPrisma.contract.findUnique.mockResolvedValue(
        makeContract({
          state: ContractState.SIGNED,
          pdfRef: 'contracts/ctr-1.pdf',
          pdfHash: 'abc123hash',
        }),
      );
      mockPdfService.readAndVerify.mockResolvedValue(Buffer.from('%PDF-test'));

      const result = await service.getSignedPdf('ctr-1', buyerUser);

      expect(result.filename).toBe('contract-ctr-1.pdf');
      expect(result.pdfHash).toBe('abc123hash');
      expect(result.buffer.toString('utf8')).toBe('%PDF-test');
    });
  });
});
