import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  CreateTrainingDto,
  UpdateTrainingDto,
} from './dto/create-training.dto';

@Injectable()
export class TrainingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublished() {
    return this.prisma.training.findMany({
      where: { published: true },
      orderBy: [{ featured: 'desc' }, { updatedAt: 'desc' }],
    });
  }

  async findPublishedBySlug(slug: string) {
    const training = await this.prisma.training.findFirst({
      where: { slug, published: true },
    });
    if (!training) throw new NotFoundException('Training not found');
    return training;
  }

  async findAll() {
    return this.prisma.training.findMany({
      orderBy: [{ updatedAt: 'desc' }],
    });
  }

  async create(dto: CreateTrainingDto) {
    try {
      return await this.prisma.training.create({ data: dto });
    } catch (error) {
      this.throwForDuplicateSlug(error);
      throw error;
    }
  }

  async update(id: number, dto: UpdateTrainingDto) {
    try {
      return await this.prisma.training.update({ where: { id }, data: dto });
    } catch (error) {
      if (this.isPrismaCode(error, 'P2025')) {
        throw new NotFoundException('Training not found');
      }
      this.throwForDuplicateSlug(error);
      throw error;
    }
  }

  async remove(id: number) {
    try {
      return await this.prisma.training.delete({ where: { id } });
    } catch (error) {
      if (this.isPrismaCode(error, 'P2025')) {
        throw new NotFoundException('Training not found');
      }
      throw error;
    }
  }

  private throwForDuplicateSlug(error: unknown): void {
    if (this.isPrismaCode(error, 'P2002')) {
      throw new ConflictException('A training with this slug already exists');
    }
  }

  private isPrismaCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }
}
