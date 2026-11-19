import { Injectable } from '@nestjs/common';
import { CreateContractDto, UpdateContractDto } from './dto';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { Contract } from './entities/contract.entity';
import { ContractStatus } from '../../common/enums';
import { ActiveUserData } from '../../common/interfaces';

@Injectable()
export class ContractsService {
  async create(createContractDto: CreateContractDto, user: ActiveUserData) {
    return {
      id: 'ctr_' + Date.now(),
      ...createContractDto,
      agentId: user.id,
      companyId: user.companyId,
      status: ContractStatus.DRAFT,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async findAll(paginationQuery: PaginationQueryDto, user: ActiveUserData) {
    const { page = 1, limit = 10 } = paginationQuery;
    const contracts: Contract[] = [];
    return createPaginatedResponse(contracts, 0, page, limit);
  }

  async findOne(id: string, user: ActiveUserData) {
    return {
      id,
      listingId: 'lst_123',
      buyerId: 'usr_buyer_1',
      agentId: 'usr_agent_1',
      salePrice: 450000,
      depositAmount: 45000,
      terms: 'Standard terms',
      status: ContractStatus.PENDING_SIGNATURES,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async update(
    id: string,
    updateContractDto: UpdateContractDto,
    user: ActiveUserData,
  ) {
    return {
      id,
      ...updateContractDto,
      updatedAt: new Date(),
    };
  }
}
