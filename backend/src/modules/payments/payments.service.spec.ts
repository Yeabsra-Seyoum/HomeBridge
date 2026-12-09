import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac } from 'crypto';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { PrismaService } from '../../database/prisma.service';
import {
  ContractState,
  PaymentStatus,
  Prisma,
} from '../../generated/prisma/client';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  let service: PaymentsService;

  const mockPrisma = {
    contract: { findUnique: jest.fn() },
    listing: { findFirst: jest.fn() },
    company: { findUnique: jest.fn() },
    agent: { findUnique: jest.fn() },
    payment: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn(),
  };

  const buyerUser: ActiveUserData = {
    id: 'buyer-1',
    email: 'buyer@test.et',
    role: Role.BUYER,
  };

  const makePayment = (overrides: Record<string, unknown> = {}) => ({
    id: '550e8400-e29b-41d4-a716-446655440000',
    buyerId: 'buyer-1',
    companyId: 'cmp-1',
    contractId: 'ctr-1',
    listingId: 'lst-1',
    amount: new Prisma.Decimal('500000.00'),
    currency: 'ETB',
    status: PaymentStatus.PENDING,
    createdAt: new Date('2026-12-08T09:00:00Z'),
    updatedAt: new Date('2026-12-08T09:00:00Z'),
    buyer: { id: 'buyer-1', fullName: 'Abebe', email: 'buyer@test.et' },
    company: { id: 'cmp-1', legalName: 'Addis Prime PLC' },
    contract: {
      id: 'ctr-1',
      type: 'RESERVATION',
      state: ContractState.AWAITING_SIGNATURES,
    },
    listing: {
      id: 'lst-1',
      title: 'Bole Apartment',
      city: 'Addis Ababa',
      subCity: 'Bole',
    },
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.PAYMENT_WEBHOOK_SECRET = 'test-webhook-secret';
    service = new PaymentsService(mockPrisma as unknown as PrismaService);
    mockPrisma.$transaction.mockImplementation((arg: unknown) =>
      typeof arg === 'function'
        ? (arg as (tx: typeof mockPrisma) => Promise<unknown>)(mockPrisma)
        : Promise.all(arg as Promise<unknown>[]),
    );
  });

  afterEach(() => {
    delete process.env.PAYMENT_WEBHOOK_SECRET;
  });

  describe('initialize', () => {
    it('requires contractId or listingId', async () => {
      await expect(
        service.initialize({ amount: 10000, currency: 'ETB' }, buyerUser),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects initializing payment for another buyer contract', async () => {
      mockPrisma.contract.findUnique.mockResolvedValue({
        id: 'ctr-1',
        buyerId: 'other-buyer',
        companyId: 'cmp-1',
        listingId: 'lst-1',
        state: ContractState.AWAITING_SIGNATURES,
        listing: { companyId: 'cmp-1' },
      });

      await expect(
        service.initialize(
          { contractId: 'ctr-1', amount: 500000, currency: 'ETB' },
          buyerUser,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('initializes PENDING payment for an approved listing and returns reference', async () => {
      mockPrisma.listing.findFirst.mockResolvedValue({
        id: 'lst-1',
        companyId: 'cmp-1',
      });
      mockPrisma.payment.create.mockResolvedValue(
        makePayment({ contractId: null, contract: null }),
      );
      mockPrisma.auditLog.create.mockResolvedValue({ id: 'aud-1' });

      const result = await service.initialize(
        { listingId: 'lst-1', amount: 500000, currency: 'ETB' },
        buyerUser,
      );

      expect(result.status).toBe(PaymentStatus.PENDING);
      expect(result.amount).toBe(500000);
      expect(result.paymentReference).toBe('HB-550E8400');
    });
  });

  describe('handleWebhook', () => {
    it('rejects missing or invalid HMAC webhook signature', async () => {
      await expect(
        service.handleWebhook(
          {
            paymentId: '550e8400-e29b-41d4-a716-446655440000',
            status: PaymentStatus.PAID,
          },
          'invalid-signature',
        ),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('validates HMAC signature and transitions PENDING -> PAID', async () => {
      const payload = {
        paymentId: '550e8400-e29b-41d4-a716-446655440000',
        status: PaymentStatus.PAID,
        gatewayRef: 'chapa_123',
      };
      const signature = createHmac('sha256', 'test-webhook-secret')
        .update(JSON.stringify(payload))
        .digest('hex');

      mockPrisma.payment.findUnique.mockResolvedValue(makePayment());
      mockPrisma.payment.update.mockResolvedValue(
        makePayment({ status: PaymentStatus.PAID }),
      );
      mockPrisma.auditLog.create.mockResolvedValue({ id: 'aud-2' });

      const result = await service.handleWebhook(payload, signature);

      expect(result.status).toBe(PaymentStatus.PAID);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'PAYMENT_WEBHOOK_PAID',
            previousStatus: PaymentStatus.PENDING,
            newStatus: PaymentStatus.PAID,
          }),
        }),
      );
    });

    it('prevents regressing VERIFIED payments', async () => {
      const payload = {
        paymentId: '550e8400-e29b-41d4-a716-446655440000',
        status: PaymentStatus.FAILED,
      };
      const signature = createHmac('sha256', 'test-webhook-secret')
        .update(JSON.stringify(payload))
        .digest('hex');

      mockPrisma.payment.findUnique.mockResolvedValue(
        makePayment({ status: PaymentStatus.VERIFIED }),
      );

      await expect(service.handleWebhook(payload, signature)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('verifyManually', () => {
    it('transitions PAID -> VERIFIED and logs audit entry', async () => {
      mockPrisma.payment.findUnique.mockResolvedValue(
        makePayment({ status: PaymentStatus.PAID }),
      );
      mockPrisma.payment.update.mockResolvedValue(
        makePayment({ status: PaymentStatus.VERIFIED }),
      );
      mockPrisma.auditLog.create.mockResolvedValue({ id: 'aud-3' });

      const result = await service.verifyManually(
        '550e8400-e29b-41d4-a716-446655440000',
        'admin-1',
        'Bank receipt confirmed',
      );

      expect(result.status).toBe(PaymentStatus.VERIFIED);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'PAYMENT_MANUALLY_VERIFIED',
            actorId: 'admin-1',
            reason: 'Bank receipt confirmed',
          }),
        }),
      );
    });
  });
});
