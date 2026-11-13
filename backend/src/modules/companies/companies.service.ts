import { Injectable } from '@nestjs/common';
import { CreateCompanyDto, UpdateCompanyDto } from './dto';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { Company } from './entities/company.entity';
import { VerificationStatus } from '../../common/enums';

@Injectable()
export class CompaniesService {
  async create(createCompanyDto: CreateCompanyDto) {
    return {
      id: 'cmp_' + Date.now(),
      ...createCompanyDto,
      verificationStatus: VerificationStatus.PENDING,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async findAll(paginationQuery: PaginationQueryDto) {
    const { page = 1, limit = 10 } = paginationQuery;
    const companies: Company[] = [];
    return createPaginatedResponse(companies, 0, page, limit);
  }

  async findOne(id: string) {
    return {
      id,
      name: 'Apex Real Estate Partners',
      legalName: 'Apex Real Estate Partners LLC',
      registrationNumber: 'REG-98765432',
      email: 'contact@apexpartners.com',
      phone: '+15551234567',
      address: '100 Financial Way, Suite 400',
      verificationStatus: VerificationStatus.VERIFIED,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async update(id: string, updateCompanyDto: UpdateCompanyDto) {
    return {
      id,
      ...updateCompanyDto,
      updatedAt: new Date(),
    };
  }
}
