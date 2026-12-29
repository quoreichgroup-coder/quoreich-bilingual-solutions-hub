import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { MAX_PENDING_ORDERS, OrdersService } from './orders.service';

describe('OrdersService', () => {
  const product = {
    id: 7,
    name: 'Stoneware cup',
    price: '12.50',
    priceXof: 7500,
    stock: 5,
  };
  const orderCreate = vi.fn();
  const orderCount = vi.fn().mockResolvedValue(0);
  const orderUpdate = vi.fn();
  const orderUpdateMany = vi.fn();
  const orderDelete = vi.fn();
  const orderItemDeleteMany = vi.fn();
  const findMany = vi.fn();
  const findUnique = vi.fn();
  const updateMany = vi.fn();
  const productUpdate = vi.fn();
  const transaction = {
    product: {
      findUnique: vi.fn().mockResolvedValue(product),
      updateMany,
      update: productUpdate,
    },
    order: {
      create: orderCreate,
      count: orderCount,
      findUnique,
      update: orderUpdate,
      updateMany: orderUpdateMany,
      delete: orderDelete,
    },
    orderItem: { deleteMany: orderItemDeleteMany },
  };
  const prisma = {
    $transaction: vi.fn((run: (client: Prisma.TransactionClient) => unknown) =>
      run(transaction as unknown as Prisma.TransactionClient),
    ),
    order: { findMany, findUnique },
  } as unknown as PrismaService;
  const service = new OrdersService(prisma);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a COD order for the authenticated user using current product prices', async () => {
    orderCreate.mockResolvedValue({ id: 24 });
    updateMany.mockResolvedValue({ count: 1 });
    const checkout = {
      items: [{ productId: 7, quantity: 2 }],
      shippingName: 'Customer',
      phone: '5550100',
      address: '12 Market Street',
      city: 'Paris',
      postalCode: '75001',
    } as CreateOrderDto;

    await service.create(41, checkout);

    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 7, stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    });
    expect(orderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 41,
          total: '25.00',
          currency: 'USD',
          paymentMethod: 'COD',
          status: 'PENDING',
          shippingName: 'Customer',
        }),
      }),
    );
  });

  const checkout = (quantity: number) =>
    ({ items: [{ productId: 7, quantity }] }) as CreateOrderDto;

  it('charges the CFA price when the customer orders in CFA', async () => {
    orderCreate.mockResolvedValue({ id: 25 });
    updateMany.mockResolvedValue({ count: 1 });

    await service.create(41, { ...checkout(2), currency: 'XOF' });

    const { data } = orderCreate.mock.calls[0][0];
    expect(data).toMatchObject({ total: '15000.00', currency: 'XOF' });
    expect(data.items.create[0].price).toBe(7500);
  });

  it('refuses a CFA order for a product without a CFA price', async () => {
    transaction.product.findUnique.mockResolvedValueOnce({
      ...product,
      priceXof: null,
    });

    await expect(
      service.create(41, { ...checkout(1), currency: 'XOF' }),
    ).rejects.toThrow('No XOF price for Stoneware cup');
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('refuses a new order when the customer has too many pending', async () => {
    orderCount.mockResolvedValueOnce(MAX_PENDING_ORDERS);

    await expect(service.create(41, checkout(1))).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('applies the unit limit across repeated lines of one product', async () => {
    const line = { productId: 7, quantity: 15 };

    await expect(
      service.create(41, { items: [line, line] } as CreateOrderDto),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('refuses a total the database cannot store', async () => {
    transaction.product.findUnique.mockResolvedValueOnce({
      ...product,
      price: '99999999.99',
    });

    await expect(service.create(41, checkout(2))).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('does not deduct shipped goods again after cancel and reactivate', async () => {
    findUnique.mockResolvedValue({
      id: 24,
      status: 'CANCELLED',
      stockDeducted: true,
      updatedAt: new Date(),
      items: [{ productId: 7, quantity: 2 }],
    });
    orderUpdateMany.mockResolvedValue({ count: 1 });

    await service.update(24, { status: 'PENDING' });

    expect(updateMany).not.toHaveBeenCalled();
    expect(orderUpdate).toHaveBeenCalledWith({
      where: { id: 24 },
      data: { status: 'PENDING', stockDeducted: true },
    });
  });

  it('scopes customer order lists to the authenticated user', async () => {
    findMany.mockResolvedValue([]);

    await service.findAll(41, false);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 41 } }),
    );
  });

  it('hides another customer’s order from detail requests', async () => {
    findUnique.mockResolvedValue({ id: 5, userId: 99 });

    await expect(service.findOne(5, 41, false)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('restores reserved stock once when an order is cancelled', async () => {
    const updatedAt = new Date('2026-10-01T10:00:00.000Z');
    findUnique.mockResolvedValue({
      id: 24,
      status: 'PENDING',
      updatedAt,
      items: [{ productId: 7, quantity: 2 }],
    });
    orderUpdateMany.mockResolvedValue({ count: 1 });
    orderUpdate.mockResolvedValue({ id: 24, status: 'CANCELLED' });

    await service.update(24, { status: 'CANCELLED' });

    expect(orderUpdateMany).toHaveBeenCalledWith({
      where: { id: 24, status: 'PENDING', updatedAt },
      data: { status: 'CANCELLED' },
    });
    expect(productUpdate).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { stock: { increment: 2 } },
    });
  });

  it('does not restore stock again for an already cancelled order', async () => {
    findUnique.mockResolvedValue({
      id: 24,
      status: 'CANCELLED',
      updatedAt: new Date(),
      items: [{ productId: 7, quantity: 2 }],
    });
    orderUpdate.mockResolvedValue({ id: 24, status: 'CANCELLED' });

    await service.update(24, { status: 'CANCELLED' });

    expect(orderUpdateMany).not.toHaveBeenCalled();
    expect(productUpdate).not.toHaveBeenCalled();
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('does not restore stock when cancelling an order that was shipped', async () => {
    findUnique.mockResolvedValue({
      id: 24,
      status: 'SHIPPED',
      updatedAt: new Date(),
      items: [{ productId: 7, quantity: 2 }],
    });
    orderUpdateMany.mockResolvedValue({ count: 1 });
    orderUpdate.mockResolvedValue({ id: 24, status: 'CANCELLED' });

    await service.update(24, { status: 'CANCELLED' });

    expect(productUpdate).not.toHaveBeenCalled();
  });

  it('reserves stock again when reactivating a cancelled order', async () => {
    const updatedAt = new Date('2026-10-01T10:00:00.000Z');
    findUnique.mockResolvedValue({
      id: 24,
      status: 'CANCELLED',
      updatedAt,
      items: [{ productId: 7, quantity: 2 }],
    });
    updateMany.mockResolvedValue({ count: 1 });
    orderUpdateMany.mockResolvedValue({ count: 1 });
    orderUpdate.mockResolvedValue({ id: 24, status: 'PENDING' });

    await service.update(24, { status: 'PENDING' });

    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 7, stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    });
  });

  it('rejects reactivating an order if its items are no longer in stock', async () => {
    findUnique.mockResolvedValue({
      id: 24,
      status: 'CANCELLED',
      updatedAt: new Date(),
      items: [{ productId: 7, quantity: 2 }],
    });
    updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.update(24, { status: 'PENDING' }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(orderUpdate).not.toHaveBeenCalled();
  });

  it('rejects stale cancellation attempts without changing stock', async () => {
    findUnique.mockResolvedValue({
      id: 24,
      status: 'PENDING',
      updatedAt: new Date(),
      items: [{ productId: 7, quantity: 2 }],
    });
    orderUpdateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.update(24, { status: 'CANCELLED' }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(productUpdate).not.toHaveBeenCalled();
  });

  it('restores stock once when concurrent requests cancel the same order', async () => {
    findUnique.mockResolvedValue({
      id: 24,
      status: 'PENDING',
      updatedAt: new Date('2026-10-01T10:00:00.000Z'),
      items: [{ productId: 7, quantity: 2 }],
    });
    orderUpdateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    orderUpdate.mockResolvedValue({ id: 24, status: 'CANCELLED' });

    const results = await Promise.allSettled([
      service.update(24, { status: 'CANCELLED' }),
      service.update(24, { status: 'CANCELLED' }),
    ]);

    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    expect(
      results.filter((result) => result.status === 'rejected'),
    ).toHaveLength(1);
    expect(productUpdate).toHaveBeenCalledTimes(1);
  });

  it('restores stock when deleting a non-cancelled order', async () => {
    const updatedAt = new Date('2026-10-01T10:00:00.000Z');
    findUnique.mockResolvedValue({
      id: 24,
      status: 'PENDING',
      updatedAt,
      items: [{ productId: 7, quantity: 2 }],
    });
    orderUpdateMany.mockResolvedValue({ count: 1 });
    orderItemDeleteMany.mockResolvedValue({ count: 1 });
    orderDelete.mockResolvedValue({ id: 24 });

    await service.remove(24);

    expect(orderUpdateMany).toHaveBeenCalledWith({
      where: { id: 24, status: 'PENDING', updatedAt },
      data: { updatedAt: new Date(updatedAt.getTime() + 1) },
    });
    expect(productUpdate).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { stock: { increment: 2 } },
    });
  });

  it('does not restore stock when deleting an already cancelled order', async () => {
    findUnique.mockResolvedValue({
      id: 24,
      status: 'CANCELLED',
      updatedAt: new Date(),
      items: [{ productId: 7, quantity: 2 }],
    });
    orderUpdateMany.mockResolvedValue({ count: 1 });
    orderItemDeleteMany.mockResolvedValue({ count: 1 });
    orderDelete.mockResolvedValue({ id: 24 });

    await service.remove(24);

    expect(productUpdate).not.toHaveBeenCalled();
  });

  it('does not restore stock when deleting an order that was shipped', async () => {
    findUnique.mockResolvedValue({
      id: 24,
      status: 'SHIPPED',
      updatedAt: new Date(),
      items: [{ productId: 7, quantity: 2 }],
    });
    orderUpdateMany.mockResolvedValue({ count: 1 });
    orderItemDeleteMany.mockResolvedValue({ count: 1 });
    orderDelete.mockResolvedValue({ id: 24 });

    await service.remove(24);

    expect(productUpdate).not.toHaveBeenCalled();
  });
});
