import { LoginAttempts } from './login-attempts';

describe('LoginAttempts', () => {
  const fail = (attempts: LoginAttempts, times: number, now = 0) => {
    for (let i = 0; i < times; i += 1) attempts.register('a@b.co', now);
  };

  it('blocks an account after ten attempts, then lets it retry', () => {
    const attempts = new LoginAttempts();
    fail(attempts, 10);

    expect(() => attempts.register('a@b.co', 1)).toThrow('Too many');
    expect(() => attempts.register('other@b.co', 1)).not.toThrow();
    expect(() => attempts.register('a@b.co', 15 * 60_000)).not.toThrow();
  });

  it('forgets failures after a successful login', () => {
    const attempts = new LoginAttempts();
    fail(attempts, 9);
    attempts.clear('a@b.co');

    expect(() => fail(attempts, 10)).not.toThrow();
  });
});
