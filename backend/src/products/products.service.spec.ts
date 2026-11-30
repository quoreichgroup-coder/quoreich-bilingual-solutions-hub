import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  it('maps order references to a conflict while removing related image rows transactionally', async () => {
    const deleteImages = vi.fn();
    const deleteProduct = vi.fn().mockRejectedValue({ code: 'P2003' });
    const prisma = {
      $transaction: vi.fn((callback: (transaction: unknown) => unknown) =>
        callback({
          image: { deleteMany: deleteImages },
          product: { delete: deleteProduct },
        }),
      ),
    } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    await expect(service.remove(12)).rejects.toBeInstanceOf(ConflictException);
    expect(deleteImages).toHaveBeenCalledWith({ where: { productId: 12 } });
    expect(deleteProduct).toHaveBeenCalledWith({ where: { id: 12 } });
  });
});
