import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Currency } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { CreateOrderDto, MAX_UNITS_PER_PRODUCT } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

/** Unpaid orders hold stock, so one customer may only have a few open. */
export const MAX_PENDING_ORDERS = 5;
/** Largest total the Decimal(10, 2) column can hold, in cents. */
const MAX_TOTAL_CENTS = 9_999_999_999;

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

    if ([...quantities.values()].some((q) => q > MAX_UNITS_PER_PRODUCT)) {
      throw new BadRequestException('Order quantity limit exceeded');
    }

    const currency = dto.currency ?? Currency.USD;
    return this.prisma.$transaction(async (transaction) => {
      const pendingOrders = await transaction.order.count({
        where: { userId, status: 'PENDING' },
      });
      if (pendingOrders >= MAX_PENDING_ORDERS) {
        throw new ConflictException('Too many pending orders');
      }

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
          const price =
            currency === Currency.XOF ? product.priceXof : product.price;
          if (price === null) {
            throw new ConflictException(
              `No ${currency} price for ${product.name}`,
            );
          }
          return { product, quantity, price };
        }),
      );
      const totalCents = items.reduce(
        (sum, item) =>
          sum + Math.round(Number(item.price) * 100) * item.quantity,
        0,
      );
      if (totalCents > MAX_TOTAL_CENTS) {
        throw new BadRequestException('Order total is too large');
      }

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
          currency,
          paymentMethod: 'COD',
          status: 'PENDING',
          shippingName: dto.shippingName,
          phone: dto.phone,
          address: dto.address,
          city: dto.city,
          postalCode: dto.postalCode,
          items: {
            create: items.map(({ product, quantity, price }) => ({
              productId: product.id,
              quantity,
              price,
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

      // Shipped goods have left: cancelling keeps them deducted, so a later
      // reactivation must not deduct them a second time.
      let stockDeducted = current.stockDeducted;
      if (dto.status === 'CANCELLED' && current.status !== 'SHIPPED') {
        stockDeducted = false;
        for (const item of current.items) {
          await transaction.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      } else if (current.status === 'CANCELLED' && !current.stockDeducted) {
        stockDeducted = true;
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

      return transaction.order.update({
        where: { id },
        data: { status: dto.status, stockDeducted },
      });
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
