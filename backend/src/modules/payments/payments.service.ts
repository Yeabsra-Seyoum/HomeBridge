import { Injectable } from '@nestjs/common';
import { CreatePaymentDto } from './dto';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { Payment, PaymentStatus } from './entities/payment.entity';
import { ActiveUserData } from '../../common/interfaces';

@Injectable()
export class PaymentsService {
  async processPayment(
    createPaymentDto: CreatePaymentDto,
    user: ActiveUserData,
  ) {
    return {
      id: 'pay_' + Date.now(),
      ...createPaymentDto,
      userId: user.id,
      transactionReference:
        'txn_' + Math.random().toString(36).substring(2, 12),
      status: PaymentStatus.COMPLETED,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async findAll(paginationQuery: PaginationQueryDto, user: ActiveUserData) {
    const { page = 1, limit = 10 } = paginationQuery;
    const payments: Payment[] = [];
    return createPaginatedResponse(payments, 0, page, limit);
  }

  async findOne(id: string, user: ActiveUserData) {
    return {
      id,
      amount: 45000,
      currency: 'USD',
      userId: user.id,
      paymentMethod: 'STRIPE_CARD',
      transactionReference: 'txn_mock_reference',
      status: PaymentStatus.COMPLETED,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
}
