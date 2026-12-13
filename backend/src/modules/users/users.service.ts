import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { PaginatedResult } from '../../common/interfaces';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { PrismaService } from '../../database/prisma.service';
import {
  BuyerPreference,
  Prisma,
  PropertyType,
} from '../../generated/prisma/client';
import {
  ListUsersQueryDto,
  UpdateProfileDto,
  UpsertPreferencesDto,
} from './dto';

/** Fields that are safe to return to clients (never passwordHash). */
const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{
  select: typeof PUBLIC_USER_SELECT;
}>;

export interface BuyerPreferenceResponse {
  id: string;
  buyerId: string;
  budgetMin: number | null;
  budgetMax: number | null;
  locations: string[];
  propertyTypes: PropertyType[];
  bedrooms: number | null;
  sizeMin: number | null;
  sizeMax: number | null;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<PublicUser> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: PUBLIC_USER_SELECT,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<PublicUser> {
    await this.getProfile(userId);

    const data: Prisma.UserUpdateInput = {};
    if (dto.fullName !== undefined) {
      data.fullName = dto.fullName;
    }
    if (dto.phone !== undefined) {
      // An empty string or null removes the phone number
      data.phone = dto.phone ? dto.phone : null;
    }

    if (Object.keys(data).length === 0) {
      return this.getProfile(userId);
    }

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: PUBLIC_USER_SELECT,
    });
  }

  async getPreferences(
    buyerId: string,
  ): Promise<BuyerPreferenceResponse | null> {
    const preference = await this.prisma.buyerPreference.findUnique({
      where: { buyerId },
    });

    return preference ? this.toPreferenceResponse(preference) : null;
  }

  async upsertPreferences(
    buyerId: string,
    dto: UpsertPreferencesDto,
  ): Promise<BuyerPreferenceResponse> {
    const existing = await this.prisma.buyerPreference.findUnique({
      where: { buyerId },
    });

    // Check ranges against the stored values too, since a request may
    // change only one end of a range
    const pick = (
      incoming: number | null | undefined,
      stored: Prisma.Decimal | null | undefined,
    ) => (incoming !== undefined ? incoming : this.toNumber(stored));

    this.assertRange(
      'budgetMin',
      'budgetMax',
      pick(dto.budgetMin, existing?.budgetMin),
      pick(dto.budgetMax, existing?.budgetMax),
    );
    this.assertRange(
      'sizeMin',
      'sizeMax',
      pick(dto.sizeMin, existing?.sizeMin),
      pick(dto.sizeMax, existing?.sizeMax),
    );

    const data = {
      ...(dto.budgetMin !== undefined && { budgetMin: dto.budgetMin }),
      ...(dto.budgetMax !== undefined && { budgetMax: dto.budgetMax }),
      ...(dto.locations !== undefined && { locations: dto.locations ?? [] }),
      ...(dto.propertyTypes !== undefined && {
        propertyTypes: dto.propertyTypes ?? [],
      }),
      ...(dto.bedrooms !== undefined && { bedrooms: dto.bedrooms }),
      ...(dto.sizeMin !== undefined && { sizeMin: dto.sizeMin }),
      ...(dto.sizeMax !== undefined && { sizeMax: dto.sizeMax }),
    };

    const preference = await this.prisma.buyerPreference.upsert({
      where: { buyerId },
      create: { buyerId, ...data },
      update: data,
    });

    return this.toPreferenceResponse(preference);
  }

  async findAll(
    query: ListUsersQueryDto,
  ): Promise<PaginatedResult<PublicUser>> {
    const {
      page = 1,
      limit = 10,
      role,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(role && { role }),
      ...(search && {
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search } },
        ],
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: PUBLIC_USER_SELECT,
        orderBy: { [sortBy]: sortOrder === 'ASC' ? 'asc' : 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return createPaginatedResponse(items, total, page, limit);
  }

  async deactivate(
    id: string,
    actorId: string,
  ): Promise<{ id: string; deletedAt: Date }> {
    if (id === actorId) {
      throw new ForbiddenException('You cannot deactivate your own account');
    }

    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, role: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role === Role.ADMIN) {
      throw new ForbiddenException('Admin accounts cannot be deactivated');
    }

    const deletedAt = new Date();

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { deletedAt },
      }),
      this.prisma.auditLog.create({
        data: {
          entityType: 'User',
          entityId: id,
          action: 'USER_DEACTIVATED',
          previousStatus: 'ACTIVE',
          newStatus: 'DEACTIVATED',
          actorId,
        },
      }),
    ]);

    return { id, deletedAt };
  }

  private assertRange(
    minField: string,
    maxField: string,
    min: number | null | undefined,
    max: number | null | undefined,
  ): void {
    if (min != null && max != null && min > max) {
      throw new BadRequestException(
        `${minField} must be less than or equal to ${maxField}`,
      );
    }
  }

  private toNumber(value: Prisma.Decimal | null | undefined): number | null {
    return value == null ? null : value.toNumber();
  }

  private toPreferenceResponse(
    preference: BuyerPreference,
  ): BuyerPreferenceResponse {
    return {
      ...preference,
      budgetMin: this.toNumber(preference.budgetMin),
      budgetMax: this.toNumber(preference.budgetMax),
      sizeMin: this.toNumber(preference.sizeMin),
      sizeMax: this.toNumber(preference.sizeMax),
    };
  }
}
