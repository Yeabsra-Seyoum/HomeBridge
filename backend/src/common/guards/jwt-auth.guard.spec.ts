import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  let reflector: Reflector;
  let guard: JwtAuthGuard;
  let passportCanActivate: jest.SpyInstance;

  const createContext = (request: Record<string, unknown>) =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => request }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new JwtAuthGuard(reflector);
    // The parent class is the passport guard that validates the JWT
    passportCanActivate = jest.spyOn(
      Object.getPrototypeOf(JwtAuthGuard.prototype) as InstanceType<
        ReturnType<typeof AuthGuard>
      >,
      'canActivate',
    );
  });

  afterEach(() => passportCanActivate.mockRestore());

  describe('public routes', () => {
    beforeEach(() => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    });

    it('allows anonymous requests without touching passport', async () => {
      await expect(
        guard.canActivate(createContext({ headers: {} })),
      ).resolves.toBe(true);
      expect(passportCanActivate).not.toHaveBeenCalled();
    });

    it('reads the user when a valid token is sent', async () => {
      const request = { headers: { authorization: 'Bearer good' } } as Record<
        string,
        unknown
      >;
      passportCanActivate.mockImplementation(async () => {
        request.user = { id: 'u1' };
        return true;
      });

      await expect(guard.canActivate(createContext(request))).resolves.toBe(
        true,
      );
      expect(request.user).toEqual({ id: 'u1' });
    });

    it('treats an invalid token as anonymous instead of failing', async () => {
      const request = { headers: { authorization: 'Bearer bad' } } as Record<
        string,
        unknown
      >;
      passportCanActivate.mockRejectedValue(new UnauthorizedException());

      await expect(guard.canActivate(createContext(request))).resolves.toBe(
        true,
      );
      expect(request.user).toBeUndefined();
    });
  });

  it('still rejects protected routes without a valid token', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    passportCanActivate.mockRejectedValue(new UnauthorizedException());

    await expect(
      guard.canActivate(createContext({ headers: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
