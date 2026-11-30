import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuthService } from './auth.service';

vi.mock('bcrypt', () => ({ hash: vi.fn(), compare: vi.fn() }));

describe('AuthService', () => {
  it('always registers a client and never returns the password hash', async () => {
    const user = {
      id: 8,
      email: 'shopper@example.com',
      password: 'stored-hash',
      role: Role.CLIENT,
      active: true,
    };
    const create = vi.fn().mockResolvedValue(user);
    const prisma = { user: { create } } as unknown as PrismaService;
    const jwt = {
      sign: vi.fn().mockReturnValue('signed-token'),
    } as unknown as JwtService;
    const hash = vi.mocked(bcrypt.hash);
    hash.mockResolvedValue('stored-hash');
    const service = new AuthService(prisma, jwt);

    const result = await service.register({
      email: user.email,
      password: 'correct horse battery staple',
      role: Role.ADMIN,
    } as never);

    expect(create).toHaveBeenCalledWith({
      data: {
        email: user.email,
        password: 'stored-hash',
        role: Role.CLIENT,
        active: true,
      },
    });
    expect(result).toEqual({
      user: { id: user.id, email: user.email, role: Role.CLIENT, active: true },
      token: 'signed-token',
    });
    expect(result.user).not.toHaveProperty('password');
  });

  it('rejects a missing or inactive account when resolving the current session', async () => {
    const findUnique = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 8,
        email: 'shopper@example.com',
        role: Role.CLIENT,
        active: false,
      });
    const service = new AuthService(
      { user: { findUnique } } as unknown as PrismaService,
      {} as JwtService,
    );

    await expect(service.getCurrentUser(8)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(service.getCurrentUser(8)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
