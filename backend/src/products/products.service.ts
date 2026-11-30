import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateProductDto, images: string[] = []) {
    return this.prisma.product.create({
      data: {
        ...dto,
        images: images?.length
          ? { create: images.map((url) => ({ url })) }
          : undefined,
      },
      include: { images: true },
    });
  }

  async findAll() {
    return this.prisma.product.findMany({ include: { images: true } });
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async update(id: number, dto: UpdateProductDto, images: string[] = []) {
    return this.prisma.product.update({
      where: { id },
      data: {
        ...dto,
        images: images?.length
          ? { create: images.map((url) => ({ url })) }
          : undefined,
      },
      include: { images: true },
    });
  }

  async findImage(productId: number, imageId: number) {
    const image = await this.prisma.image.findFirst({
      where: { id: imageId, productId },
    });
    if (!image) throw new NotFoundException('Product image not found');
    return image;
  }

  async removeImage(productId: number, imageId: number) {
    await this.findImage(productId, imageId);
    return this.prisma.image.delete({ where: { id: imageId } });
  }

  async remove(id: number) {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        await transaction.image.deleteMany({ where: { productId: id } });
        return transaction.product.delete({ where: { id } });
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2003') {
        throw new ConflictException(
          'Products in existing orders cannot be deleted',
        );
      }
      if ((error as { code?: string }).code === 'P2025') {
        throw new NotFoundException('Product not found');
      }
      throw error;
    }
  }

  async count() {
    return this.prisma.product.count();
  }
}
