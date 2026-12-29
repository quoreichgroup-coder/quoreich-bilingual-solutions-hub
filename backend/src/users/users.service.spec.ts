import { ConflictException } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma.service';
import { UsersService } from './users.service';

vi.mock('bcrypt', () => ({ hash: vi.fn() }));

const admin = { userId: 2, role: Role.ADMIN };
const superAdmin = { userId: 3, role: Role.SUPER_ADMIN };

describe('UsersService', () => {
  const serviceFor = (role: Role) => {
    const user = {
      findUnique: vi.fn().mockResolvedValue({ id: 1, role, active: true }),
      count: vi.fn().mockResolvedValue(1),
      update: vi.fn().mockResolvedValue({ id: 1 }),
      delete: vi.fn(),
    };
    const prisma = {
      user,
      order: { count: vi.fn().mockResolvedValue(0) },
    } as unknown as PrismaService;
    return { service: new UsersService(prisma), user };
  };

  it.each([admin, superAdmin])(
    'never lets $role touch a super administrator',
    async (actor) => {
      const { service, user } = serviceFor(Role.SUPER_ADMIN);
      const refused = 'The super administrator account is protected';

      await expect(service.remove(1, actor)).rejects.toThrow(refused);
      await expect(service.updateStatus(1, actor, false)).rejects.toThrow(
        refused,
      );
      await expect(service.updateRole(1, actor, Role.CLIENT)).rejects.toThrow(
        refused,
      );
      expect(user.update).not.toHaveBeenCalled();
      expect(user.delete).not.toHaveBeenCalled();
    },
  );

  it('lets only a super administrator manage administrators', async () => {
    const refused = 'Only the super administrator can manage administrators';
    const existing = serviceFor(Role.ADMIN);
    await expect(existing.service.remove(1, admin)).rejects.toThrow(refused);
    await expect(
      existing.service.updateStatus(1, admin, false),
    ).rejects.toThrow(refused);
    await expect(existing.service.remove(1, superAdmin)).resolves.toMatchObject(
      { outcome: 'deleted' },
    );

    const client = serviceFor(Role.CLIENT);
    await expect(
      client.service.updateRole(1, admin, Role.ADMIN),
    ).rejects.toThrow(refused);
    await client.service.updateRole(1, superAdmin, Role.ADMIN);
    expect(client.user.update).toHaveBeenCalledOnce();
  });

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

    await expect(
      service.updateRole(1, superAdmin, Role.CLIENT),
    ).rejects.toBeInstanceOf(ConflictException);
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

    await expect(
      service.updateStatus(4, { ...superAdmin, userId: 4 }, false),
    ).rejects.toBeInstanceOf(ConflictException);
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

    await expect(service.remove(7, admin)).resolves.toEqual({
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

    await expect(service.remove(9, admin)).resolves.toEqual({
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
