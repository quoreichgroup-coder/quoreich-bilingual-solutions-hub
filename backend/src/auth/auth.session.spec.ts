import { INestApplication, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { Test } from '@nestjs/testing';
import { PassportModule } from '@nestjs/passport';
import { PrismaService } from '../prisma.service';
import { PasswordResetService } from './password-reset.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtStrategy } from './jwt.strategy';

describe('JWT cookie session', () => {
  const secret = 'test-session-secret';
  const findUnique = vi.fn();
  const login = vi.fn();
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({ secret }),
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: 20 }]),
      ],
      controllers: [AuthController],
      providers: [
        { provide: PasswordResetService, useValue: {} },
        JwtAuthGuard,
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: { get: () => secret },
        },
        {
          provide: PrismaService,
          useValue: { user: { findUnique } },
        },
        {
          provide: AuthService,
          useValue: {
            getCurrentUser: vi.fn().mockResolvedValue({ id: 8 }),
            login,
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
    jwt = moduleRef.get(JwtService);
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('limits repeated login attempts', async () => {
    login.mockRejectedValue(new UnauthorizedException('Invalid credentials'));
    const url = `${await app.getUrl()}/auth/login`;
    const statuses: number[] = [];

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: 'shopper@example.com',
          password: 'wrong',
        }),
      });
      statuses.push(response.status);
    }

    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
    expect(login).toHaveBeenCalledTimes(5);
  });

  it('rejects expired session cookies', async () => {
    const expiredToken = jwt.sign({ sub: 8 }, { expiresIn: -1 });
    const response = await fetch(`${await app.getUrl()}/auth/me`, {
      headers: { cookie: `quoreich_session=${expiredToken}` },
    });

    expect(response.status).toBe(401);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects sessions for unavailable accounts', async () => {
    findUnique.mockResolvedValue(null);
    const validToken = jwt.sign({ sub: 8 });
    const response = await fetch(`${await app.getUrl()}/auth/me`, {
      headers: { cookie: `quoreich_session=${validToken}` },
    });

    expect(response.status).toBe(401);
  });

  it('rejects tokens issued before the last logout', async () => {
    const account = { id: 8, role: 'CLIENT', active: true, tokenVersion: 1 };
    findUnique.mockResolvedValue(account);
    const status = async (ver?: number) => {
      const token = jwt.sign({ sub: 8, ver });
      const response = await fetch(`${await app.getUrl()}/auth/me`, {
        headers: { cookie: `quoreich_session=${token}` },
      });
      return response.status;
    };

    expect(await status(1)).toBe(200);
    expect(await status(0)).toBe(401);
    expect(await status()).toBe(401);
    findUnique.mockResolvedValue({ ...account, tokenVersion: 0 });
    expect(await status()).toBe(200);
  });
});
