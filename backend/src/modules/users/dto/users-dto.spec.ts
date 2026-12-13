import {
  ArgumentMetadata,
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';
import { ListUsersQueryDto } from './list-users-query.dto';
import { UpdateProfileDto } from './update-profile.dto';
import { UpsertPreferencesDto } from './upsert-preferences.dto';

// Same options as the global pipe in main.ts
const pipe = new ValidationPipe({
  whitelist: true,
  transform: true,
  forbidNonWhitelisted: true,
  transformOptions: { enableImplicitConversion: true },
});

const validate = <T>(
  metatype: new () => T,
  value: unknown,
  type: ArgumentMetadata['type'] = 'body',
) => pipe.transform(value, { type, metatype }) as Promise<T>;

describe('Users DTO validation', () => {
  describe('UpsertPreferencesDto', () => {
    it('accepts a full valid body and dedupes lists', async () => {
      const dto = await validate(UpsertPreferencesDto, {
        budgetMin: 1000000,
        budgetMax: '5000000',
        locations: [' Bole ', 'Bole', 'Kirkos'],
        propertyTypes: ['APARTMENT', 'APARTMENT', 'VILLA'],
        bedrooms: 3,
        sizeMin: 80.5,
        sizeMax: 200,
      });

      expect(dto.budgetMax).toBe(5000000);
      expect(dto.locations).toEqual(['Bole', 'Kirkos']);
      expect(dto.propertyTypes).toEqual(['APARTMENT', 'VILLA']);
    });

    it('keeps null so the service can clear a value', async () => {
      const dto = await validate(UpsertPreferencesDto, {
        budgetMin: null,
        bedrooms: null,
      });
      expect(dto.budgetMin).toBeNull();
      expect(dto.bedrooms).toBeNull();
    });

    it.each([
      [{ propertyTypes: ['CASTLE'] }],
      [{ budgetMin: -1 }],
      [{ bedrooms: 2.5 }],
      [{ locations: [''] }],
      [{ locations: 'Bole' }],
      [{ unknownField: true }],
    ])('rejects %j', async (body) => {
      await expect(validate(UpsertPreferencesDto, body)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('UpdateProfileDto', () => {
    it('trims fullName', async () => {
      const dto = await validate(UpdateProfileDto, { fullName: '  Abebe  ' });
      expect(dto.fullName).toBe('Abebe');
    });

    it.each([[{ fullName: ' ' }], [{ email: 'x@y.et' }], [{ role: 'ADMIN' }]])(
      'rejects %j',
      async (body) => {
        await expect(validate(UpdateProfileDto, body)).rejects.toBeInstanceOf(
          BadRequestException,
        );
      },
    );
  });

  describe('ListUsersQueryDto', () => {
    it('parses query strings and applies defaults', async () => {
      const dto = await validate(
        ListUsersQueryDto,
        { page: '2', limit: '20', role: 'AGENT' },
        'query',
      );
      expect(dto).toMatchObject({
        page: 2,
        limit: 20,
        role: 'AGENT',
        sortBy: 'createdAt',
      });
    });

    it.each([[{ sortBy: 'passwordHash' }], [{ role: 'SYSTEM_ADMIN' }]])(
      'rejects %j',
      async (query) => {
        await expect(
          validate(ListUsersQueryDto, query, 'query'),
        ).rejects.toBeInstanceOf(BadRequestException);
      },
    );
  });
});
