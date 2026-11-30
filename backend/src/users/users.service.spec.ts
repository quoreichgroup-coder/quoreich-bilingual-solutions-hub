import { ConflictException } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma.service';
import { UsersService } from './users.service';

vi.mock('bcrypt', () => ({ hash: vi.fn() }));

describe('UsersService', () => {
  it('prevents demoting the last active administrator', async () => {
    const update = vi.fn();
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 1,
          role: Role.ADMIN,
          active: true,
        }),
        count: vi.fn().mockResolvedValue(0),
        update,
      },
    } as unknown as PrismaService;
    const service = new UsersService(prisma);

    await expect(service.updateRole(1, Role.CLIENT)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(update).not.toHaveBeenCalled();
  });

  it('prevents an administrator from suspending their own account', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 4,
          role: Role.ADMIN,
          active: true,
        }),
      },
    } as unknown as PrismaService;
    const service = new UsersService(prisma);

    await expect(service.updateStatus(4, 4, false)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('deletes accounts without orders', async () => {
    const user = {
      findUnique: vi.fn().mockResolvedValue({
        id: 7,
        role: Role.CLIENT,
        active: true,
      }),
      delete: vi.fn(),
    };
    const prisma = {
      user,
      order: { count: vi.fn().mockResolvedValue(0) },
    } as unknown as PrismaService;
    const service = new UsersService(prisma);

    await expect(service.remove(7, 2)).resolves.toEqual({
      outcome: 'deleted',
      active: false,
    });
    expect(user.delete).toHaveBeenCalledWith({ where: { id: 7 } });
  });

  it('anonymizes accounts with orders while preserving their records', async () => {
    const orderUpdateMany = vi.fn();
    const userUpdate = vi.fn();
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 9,
          role: Role.CLIENT,
          active: true,
        }),
      },
      order: { count: vi.fn().mockResolvedValue(2) },
      $transaction: vi.fn(async (callback: (transaction: unknown) => unknown) =>
        callback({
          order: { updateMany: orderUpdateMany },
          user: { update: userUpdate },
        }),
      ),
    } as unknown as PrismaService;
    vi.mocked(bcrypt.hash).mockResolvedValue('replacement-hash');
    const service = new UsersService(prisma);

    await expect(service.remove(9, 2)).resolves.toEqual({
      outcome: 'anonymized',
      active: false,
    });
    expect(orderUpdateMany).toHaveBeenCalledWith({
      where: { userId: 9 },
      data: {
        shippingName: 'Client supprimé',
        phone: null,
        address: null,
        city: null,
        postalCode: null,
      },
    });
    expect(userUpdate).toHaveBeenCalledWith({
      where: { id: 9 },
      data: expect.objectContaining({
        email: expect.stringMatching(/^deleted-9-.+@deleted\.invalid$/),
        password: 'replacement-hash',
        role: Role.CLIENT,
        active: false,
      }),
    });
  });
});
