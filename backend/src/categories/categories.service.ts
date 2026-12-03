import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { sanitizeText, slugify } from '../common/utils/sanitize.util';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/categories.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(includeInactive = false) {
    return this.prisma.category.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
    });
  }

  async findBySlug(slug: string) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async create(dto: CreateCategoryDto) {
    const name = sanitizeText(dto.name);
    const slug = slugify(dto.slug || name);
    const existing = await this.prisma.category.findFirst({
      where: { OR: [{ name }, { slug }] },
    });
    if (existing) {
      throw new ConflictException('A category with this name or slug already exists');
    }

    return this.prisma.category.create({
      data: {
        name,
        slug,
        description: dto.description ? sanitizeText(dto.description) : null,
        imageUrl: dto.imageUrl || null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async update(id: string, dto: Partial<UpdateCategoryDto>) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Category not found');

    const name = dto.name ? sanitizeText(dto.name) : existing.name;
    const slug = dto.slug ? slugify(dto.slug) : dto.name ? slugify(name) : existing.slug;

    return this.prisma.category.update({
      where: { id },
      data: {
        name,
        slug,
        description:
          dto.description !== undefined
            ? dto.description
              ? sanitizeText(dto.description)
              : null
            : existing.description,
        imageUrl: dto.imageUrl !== undefined ? dto.imageUrl || null : existing.imageUrl,
        sortOrder: dto.sortOrder ?? existing.sortOrder,
        isActive: dto.isActive ?? existing.isActive,
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) throw new NotFoundException('Category not found');
    if (existing._count.products > 0) {
      throw new ConflictException(
        'Cannot delete category with assigned products. Reassign or remove products first.',
      );
    }

    await this.prisma.category.delete({ where: { id } });
    return { message: 'Category deleted' };
  }
}
