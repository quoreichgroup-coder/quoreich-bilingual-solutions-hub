import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateOrderDto) {
    const quantities = new Map<number, number>();
    for (const item of dto.items) {
      quantities.set(
        item.productId,
        (quantities.get(item.productId) || 0) + item.quantity,
      );
    }

    return this.prisma.$transaction(async (transaction) => {
      const items = await Promise.all(
        [...quantities.entries()].map(async ([productId, quantity]) => {
          const product = await transaction.product.findUnique({
            where: { id: productId },
          });
          if (!product)
            throw new BadRequestException(`Product ${productId} not found`);
          if (product.stock < quantity) {
            throw new ConflictException(
              `Insufficient stock for ${product.name}`,
            );
          }
          return { product, quantity };
        }),
      );
      const totalCents = items.reduce(
        (sum, item) =>
          sum + Math.round(Number(item.product.price) * 100) * item.quantity,
        0,
      );

      for (const item of items) {
        const updated = await transaction.product.updateMany({
          where: { id: item.product.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) {
          throw new ConflictException(
            `Insufficient stock for ${item.product.name}`,
          );
        }
      }

      return transaction.order.create({
        data: {
          userId,
          total: (totalCents / 100).toFixed(2),
          paymentMethod: 'COD',
          status: 'PENDING',
          shippingName: dto.shippingName,
          phone: dto.phone,
          address: dto.address,
          city: dto.city,
          postalCode: dto.postalCode,
          items: {
            create: items.map(({ product, quantity }) => ({
              productId: product.id,
              quantity,
              price: product.price,
            })),
          },
        },
        include: {
          items: { include: { product: { include: { images: true } } } },
        },
      });
    });
  }

  async findAll(userId: number, isAdmin: boolean) {
    return this.prisma.order.findMany({
      where: isAdmin ? undefined : { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, email: true } },
        items: { include: { product: { include: { images: true } } } },
      },
    });
  }

  async findOne(id: number, userId: number, isAdmin: boolean) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { product: { include: { images: true } } } },
      },
    });
    if (!order || (!isAdmin && order.userId !== userId)) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  async update(id: number, dto: UpdateOrderDto) {
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.order.findUnique({
        where: { id },
        include: { items: { select: { productId: true, quantity: true } } },
      });
      if (!current) throw new NotFoundException('Order not found');
      if (!dto.status || dto.status === current.status) {
        return transaction.order.update({ where: { id }, data: dto });
      }

      const changed = await transaction.order.updateMany({
        where: { id, status: current.status, updatedAt: current.updatedAt },
        data: { status: dto.status },
      });
      if (changed.count !== 1) {
        throw new ConflictException('Order status changed; refresh and retry');
      }

      if (
        dto.status === 'CANCELLED' &&
        current.status !== 'CANCELLED' &&
        current.status !== 'SHIPPED'
      ) {
        for (const item of current.items) {
          await transaction.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      } else if (current.status === 'CANCELLED') {
        for (const item of current.items) {
          const reserved = await transaction.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (reserved.count !== 1) {
            throw new ConflictException(
              'Insufficient stock to reactivate this order',
            );
          }
        }
      }

      return transaction.order.update({ where: { id }, data: dto });
    });
  }

  async remove(id: number) {
    return this.prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findUnique({
        where: { id },
        include: { items: { select: { productId: true, quantity: true } } },
      });
      if (!order) throw new NotFoundException('Order not found');

      const deleted = await transaction.order.updateMany({
        where: { id, status: order.status, updatedAt: order.updatedAt },
        data: {
          updatedAt: new Date(order.updatedAt.getTime() + 1),
        },
      });
      if (deleted.count !== 1) {
        throw new ConflictException('Order changed; refresh and retry');
      }

      await transaction.orderItem.deleteMany({ where: { orderId: id } });
      if (order.status !== 'CANCELLED' && order.status !== 'SHIPPED') {
        for (const item of order.items) {
          await transaction.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      return transaction.order.delete({ where: { id } });
    });
  }
}
