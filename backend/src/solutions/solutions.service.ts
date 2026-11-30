import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  CreateSolutionDto,
  UpdateSolutionDto,
} from './dto/create-solution.dto';

@Injectable()
export class SolutionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublished() {
    return this.prisma.solution.findMany({
      where: { published: true },
      orderBy: [{ featured: 'desc' }, { updatedAt: 'desc' }],
    });
  }

  async findPublishedBySlug(slug: string) {
    const solution = await this.prisma.solution.findFirst({
      where: { slug, published: true },
    });
    if (!solution) throw new NotFoundException('Solution not found');
    return solution;
  }

  async findAll() {
    return this.prisma.solution.findMany({
      orderBy: [{ updatedAt: 'desc' }],
    });
  }

  async create(dto: CreateSolutionDto) {
    try {
      return await this.prisma.solution.create({ data: dto });
    } catch (error) {
      this.throwForDuplicateSlug(error);
      throw error;
    }
  }

  async update(id: number, dto: UpdateSolutionDto) {
    try {
      return await this.prisma.solution.update({ where: { id }, data: dto });
    } catch (error) {
      if (this.isPrismaCode(error, 'P2025')) {
        throw new NotFoundException('Solution not found');
      }
      this.throwForDuplicateSlug(error);
      throw error;
    }
  }

  async remove(id: number) {
    try {
      return await this.prisma.solution.delete({ where: { id } });
    } catch (error) {
      if (this.isPrismaCode(error, 'P2025')) {
        throw new NotFoundException('Solution not found');
      }
      throw error;
    }
  }

  private throwForDuplicateSlug(error: unknown): void {
    if (this.isPrismaCode(error, 'P2002')) {
      throw new ConflictException('A solution with this slug already exists');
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
