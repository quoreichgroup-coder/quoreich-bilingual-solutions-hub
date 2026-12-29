import { Response } from 'express';
import { AuthService } from './auth.service';
import type { PasswordResetService } from './password-reset.service';
import { AuthController } from './auth.controller';

describe('AuthController sessions', () => {
  const user = {
    id: 8,
    email: 'shopper@example.com',
    role: 'CLIENT',
    active: true,
  };
  const response = {
    cookie: vi.fn(),
    clearCookie: vi.fn(),
  };
  const authService = {
    login: vi.fn(),
    register: vi.fn(),
    revokeSessions: vi.fn(),
  } as unknown as AuthService;
  const controller = new AuthController(
    authService,
    {} as PasswordResetService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sets the session in a seven-day HttpOnly SameSite cookie and omits the JWT from JSON', async () => {
    vi.mocked(authService.login).mockResolvedValue({
      user,
      token: 'signed-token',
      deviceToken: 'device-token',
    });
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    let result: Awaited<ReturnType<AuthController['login']>>;
    try {
      result = await controller.login(
        { email: user.email, password: 'password' },
        {},
        response as unknown as Response,
      );
    } finally {
      if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = originalNodeEnv;
    }

    expect(response.cookie).toHaveBeenCalledWith(
      'quoreich_session',
      'signed-token',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        path: '/api/v1',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      }),
    );
    expect(result).toEqual({ user });
    expect(result).not.toHaveProperty('token');
  });

  it('clears the session cookie and revokes its token on logout', async () => {
    await expect(
      controller.logout(
        { headers: { cookie: 'quoreich_session=signed-token' } },
        response as unknown as Response,
      ),
    ).resolves.toEqual({ ok: true });
    expect(authService.revokeSessions).toHaveBeenCalledWith('signed-token');

    expect(response.clearCookie).toHaveBeenCalledWith(
      'quoreich_session',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        path: '/api/v1',
      }),
    );
  });
});
