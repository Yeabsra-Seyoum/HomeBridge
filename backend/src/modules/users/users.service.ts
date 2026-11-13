import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserDto, UpdateUserDto } from './dto';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  async create(createUserDto: CreateUserDto) {
    return {
      id: 'usr_' + Date.now(),
      ...createUserDto,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async findAll(paginationQuery: PaginationQueryDto) {
    const { page = 1, limit = 10 } = paginationQuery;
    const users: User[] = [];
    return createPaginatedResponse(users, 0, page, limit);
  }

  async findOne(id: string) {
    // Scaffold implementation
    return {
      id,
      email: 'user@homebridge.com',
      firstName: 'Jane',
      lastName: 'Doe',
      role: 'BUYER',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    return {
      id,
      ...updateUserDto,
      updatedAt: new Date(),
    };
  }

  async remove(id: string) {
    return { id, deleted: true };
  }
}
