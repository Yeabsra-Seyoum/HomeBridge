import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../enums/role.enum';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  const createContext = (userRole?: Role): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user: userRole
            ? { id: 'u1', email: 'u@test.et', role: userRole }
            : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('allows access when no roles metadata is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(createContext(Role.BUYER))).toBe(true);
  });

  it('allows access when user role matches required Prisma Role', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([Role.AGENT, Role.COMPANY]);
    expect(guard.canActivate(createContext(Role.COMPANY))).toBe(true);
  });

  it('denies access when user role does not match required roles (including ADMIN on BUYER-only route)', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.BUYER]);
    expect(guard.canActivate(createContext(Role.ADMIN))).toBe(false);
    expect(guard.canActivate(createContext(undefined))).toBe(false);
  });
});
