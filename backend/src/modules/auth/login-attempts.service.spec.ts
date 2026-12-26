import { ConfigService } from '@nestjs/config';
import authConfig from '../../config/auth.config';
import { LoginAttemptsService } from './login-attempts.service';

const MINUTE = 60 * 1000;

describe('LoginAttemptsService (NFR-SEC-007)', () => {
  let service: LoginAttemptsService;

  beforeEach(() => {
    jest.useFakeTimers();
    service = new LoginAttemptsService({
      get: () => authConfig().login,
    } as unknown as ConfigService);
  });
  afterEach(() => jest.useRealTimers());

  const fail = (times: number, email = 'a@test.et') => {
    for (let i = 0; i < times; i++) service.register(email);
  };

  it('refuses the sixth attempt with 429 and unlocks after five minutes', () => {
    fail(5);
    expect(() => service.register('a@test.et')).toThrow(
      expect.objectContaining({ status: 429 }),
    );

    jest.advanceTimersByTime(5 * MINUTE + 1);
    expect(() => service.register('a@test.et')).not.toThrow();
  });

  it('only locks the account that failed', () => {
    fail(5);
    expect(() => service.register('b@test.et')).not.toThrow();
  });

  it('forgets failures older than ten minutes', () => {
    fail(4);
    jest.advanceTimersByTime(10 * MINUTE + 1);
    fail(4);
    expect(() => service.register('a@test.et')).not.toThrow();
  });

  it('starts over after a successful login', () => {
    fail(5);
    service.clear('a@test.et');
    expect(() => fail(5)).not.toThrow();
  });
});
