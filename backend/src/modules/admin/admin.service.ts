import { Injectable } from '@nestjs/common';
import { AuditLogQueryDto } from './dto';
import { createPaginatedResponse } from '../../common/utils/pagination.util';

@Injectable()
export class AdminService {
  async getAuditLogs(query: AuditLogQueryDto) {
    const { page = 1, limit = 10 } = query;
    return createPaginatedResponse([], 0, page, limit);
  }

  async getMetrics() {
    return {
      totalUsers: 1420,
      totalListings: 560,
      activeContracts: 87,
      pendingVerifications: 12,
    };
  }
}
