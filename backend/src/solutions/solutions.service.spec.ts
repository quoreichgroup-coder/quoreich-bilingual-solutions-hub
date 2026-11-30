import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { SolutionsService } from './solutions.service';

describe('SolutionsService', () => {
  const findMany = vi.fn();
  const findFirst = vi.fn();
  const create = vi.fn();
  const update = vi.fn();
  const remove = vi.fn();
  const prisma = {
    solution: { findMany, findFirst, create, update, delete: remove },
  } as unknown as PrismaService;
  const service = new SolutionsService(prisma);

  beforeEach(() => vi.clearAllMocks());

  it('only lists published solutions on the public endpoint', async () => {
    findMany.mockResolvedValue([]);

    await service.findPublished();

    expect(findMany).toHaveBeenCalledWith({
      where: { published: true },
      orderBy: [{ featured: 'desc' }, { updatedAt: 'desc' }],
    });
  });

  it('does not expose drafts through public detail lookups', async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      service.findPublishedBySlug('draft-product'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(findFirst).toHaveBeenCalledWith({
      where: { slug: 'draft-product', published: true },
    });
  });

  it('maps duplicate slugs to a conflict', async () => {
    create.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.create({ slug: 'same-slug' } as never),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('maps missing updates to not found', async () => {
    update.mockRejectedValue({ code: 'P2025' });

    await expect(
      service.update(9, { nameFr: 'Renommé' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
