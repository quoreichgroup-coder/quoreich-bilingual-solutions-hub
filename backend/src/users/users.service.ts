import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { randomUUID, randomBytes } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma.service';
import { ListUsersDto } from './dto/list-users.dto';

/** The signed-in administrator who performs the action. */
export type Actor = { userId: number; role: Role };

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListUsersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where = query.q?.trim()
      ? {
          email: {
            contains: query.q.trim(),
            mode: 'insensitive' as const,
          },
        }
      : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items: items.map(({ _count, ...user }) => ({
        ...user,
        ordersCount: _count.orders,
      })),
      total,
      page,
      limit,
    };
  }

  async updateRole(userId: number, actor: Actor, role: Role) {
    const target = await this.findManageableUser(userId, actor);
    if (role !== Role.CLIENT) this.ensureSuperAdmin(actor);
    if (!target.active) {
      throw new ConflictException(
        'Reactivate this account before changing its role',
      );
    }

    if (target.role === Role.ADMIN && role !== Role.ADMIN) {
      await this.ensureAnotherActiveAdmin(userId);
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, role: true, active: true },
    });
    return user;
  }

  async updateStatus(userId: number, actor: Actor, active: boolean) {
    const target = await this.findManageableUser(userId, actor);
    if (!active && userId === actor.userId) {
      throw new ConflictException('You cannot suspend your own account');
    }

    if (!active && target.role === Role.ADMIN && target.active) {
      await this.ensureAnotherActiveAdmin(userId);
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { active },
      select: { id: true, email: true, role: true, active: true },
    });
  }

  async remove(userId: number, actor: Actor) {
    const target = await this.findManageableUser(userId, actor);
    if (userId === actor.userId) {
      throw new ConflictException('You cannot delete your own account');
    }
    if (target.role === Role.ADMIN && target.active) {
      await this.ensureAnotherActiveAdmin(userId);
    }

    const orderCount = await this.prisma.order.count({ where: { userId } });
    if (orderCount === 0) {
      await this.prisma.user.delete({ where: { id: userId } });
      return { outcome: 'deleted' as const, active: false };
    }

    const replacementPassword = await bcrypt.hash(
      randomBytes(32).toString('base64url'),
      10,
    );
    const email = `deleted-${userId}-${randomUUID()}@deleted.invalid`;
    await this.prisma.$transaction(async (transaction) => {
      await transaction.order.updateMany({
        where: { userId },
        data: {
          shippingName: 'Client supprimé',
          phone: null,
          address: null,
          city: null,
          postalCode: null,
        },
      });
      await transaction.user.update({
        where: { id: userId },
        data: {
          email,
          password: replacementPassword,
          role: Role.CLIENT,
          active: false,
        },
      });
    });

    return { outcome: 'anonymized' as const, active: false };
  }

  /**
   * Super administrators are untouchable, and only they manage administrators.
   */
  private async findManageableUser(userId: number, actor: Actor) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, active: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (user.role === Role.SUPER_ADMIN) {
      throw new ForbiddenException(
        'The super administrator account is protected',
      );
    }
    if (user.role === Role.ADMIN) this.ensureSuperAdmin(actor);
    return user;
  }

  private ensureSuperAdmin(actor: Actor) {
    if (actor.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException(
        'Only the super administrator can manage administrators',
      );
    }
  }

  private async ensureAnotherActiveAdmin(excludedUserId: number) {
    const otherAdmins = await this.prisma.user.count({
      where: {
        role: { in: [Role.ADMIN, Role.SUPER_ADMIN] },
        active: true,
        id: { not: excludedUserId },
      },
    });
    if (otherAdmins === 0) {
      throw new ConflictException(
        'At least one active administrator must remain',
      );
    }
  }
}
