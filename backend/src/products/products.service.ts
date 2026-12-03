import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { sanitizeText, slugify } from '../common/utils/sanitize.util';
import { CreateProductDto, ProductQueryDto, UpdateProductDto } from './dto/products.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ProductQueryDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 24, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      ...(query.includeInactive === 'true' ? {} : { isActive: true }),
      ...(query.featured === 'true' ? { isFeatured: true } : {}),
      ...(query.bestseller === 'true' ? { isBestseller: true } : {}),
      ...(query.category
        ? {
            category: {
              OR: [{ slug: query.category }, { id: query.category }],
            },
          }
        : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { shortDescription: { contains: query.q, mode: 'insensitive' } },
              { ingredients: { contains: query.q, mode: 'insensitive' } },
              { sku: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.weight
        ? {
            variants: {
              some: {
                weightLabel: { equals: query.weight, mode: 'insensitive' },
                isActive: true,
              },
            },
          }
        : {}),
    };

    const products = await this.prisma.product.findMany({
      where,
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: {
          where: query.includeInactive === 'true' ? {} : { isActive: true },
          orderBy: { weightGrams: 'asc' },
        },
      },
      orderBy:
        query.sort === 'newest'
          ? { createdAt: 'desc' }
          : query.sort === 'rating'
            ? { averageRating: 'desc' }
            : query.sort === 'bestseller'
              ? [{ isBestseller: 'desc' }, { createdAt: 'desc' }]
              : [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });

    // Apply minPrice / maxPrice / price sorting based on default lowest active variant price
    let filtered = products.filter((p) => {
      if (query.minPrice === undefined && query.maxPrice === undefined) return true;
      const effectivePrices = p.variants.map((v) => Number(v.salePrice ?? v.regularPrice));
      if (effectivePrices.length === 0) return false;
      const minVarPrice = Math.min(...effectivePrices);
      if (query.minPrice !== undefined && minVarPrice < query.minPrice) return false;
      if (query.maxPrice !== undefined && minVarPrice > query.maxPrice) return false;
      return true;
    });

    if (query.sort === 'price-asc' || query.sort === 'price-desc') {
      filtered = [...filtered].sort((a, b) => {
        const priceA = Math.min(
          ...(a.variants.length ? a.variants.map((v) => Number(v.salePrice ?? v.regularPrice)) : [0]),
        );
        const priceB = Math.min(
          ...(b.variants.length ? b.variants.map((v) => Number(v.salePrice ?? v.regularPrice)) : [0]),
        );
        return query.sort === 'price-asc' ? priceA - priceB : priceB - priceA;
      });
    }

    const total = filtered.length;
    const paginated = filtered.slice(skip, skip + limit);

    return {
      items: paginated,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: { where: { isActive: true }, orderBy: { weightGrams: 'asc' } },
        reviews: {
          where: { isApproved: true },
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!product) throw new NotFoundException('Product not found');

    const related = await this.prisma.product.findMany({
      where: {
        isActive: true,
        categoryId: product.categoryId,
        NOT: { id: product.id },
      },
      take: 4,
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: { where: { isActive: true }, orderBy: { weightGrams: 'asc' } },
      },
    });

    return { ...product, related };
  }

  async findById(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: { orderBy: { weightGrams: 'asc' } },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(dto: CreateProductDto) {
    const name = sanitizeText(dto.name);
    const slug = slugify(dto.slug || name);
    const existing = await this.prisma.product.findFirst({
      where: { OR: [{ slug }, { sku: dto.sku }] },
    });
    if (existing) {
      throw new ConflictException('A product with this slug or SKU already exists');
    }

    return this.prisma.product.create({
      data: {
        name,
        slug,
        shortDescription: sanitizeText(dto.shortDescription),
        fullDescription: sanitizeText(dto.fullDescription),
        sku: sanitizeText(dto.sku),
        categoryId: dto.categoryId,
        ingredients: sanitizeText(dto.ingredients),
        usageInstructions: sanitizeText(dto.usageInstructions),
        storageInstructions: sanitizeText(dto.storageInstructions),
        isFeatured: dto.isFeatured ?? false,
        isBestseller: dto.isBestseller ?? false,
        isActive: dto.isActive ?? true,
        metaTitle: dto.metaTitle ? sanitizeText(dto.metaTitle) : null,
        metaDescription: dto.metaDescription ? sanitizeText(dto.metaDescription) : null,
        images: {
          create: (dto.images || []).map((img, index) => ({
            url: img.url,
            altText: img.altText ? sanitizeText(img.altText) : name,
            sortOrder: img.sortOrder ?? index,
            isPrimary: img.isPrimary ?? index === 0,
          })),
        },
        variants: {
          create: dto.variants.map((v) => ({
            weightLabel: sanitizeText(v.weightLabel),
            weightGrams: v.weightGrams,
            sku: sanitizeText(v.sku),
            regularPrice: v.regularPrice,
            salePrice: v.salePrice ?? null,
            stock: v.stock,
            isActive: v.isActive ?? true,
          })),
        },
      },
      include: {
        category: true,
        images: true,
        variants: { orderBy: { weightGrams: 'asc' } },
      },
    });
  }

  async update(id: string, dto: Partial<UpdateProductDto>) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found');

    const name = dto.name ? sanitizeText(dto.name) : existing.name;
    const slug = dto.slug ? slugify(dto.slug) : dto.name ? slugify(name) : existing.slug;

    return this.prisma.$transaction(async (tx) => {
      if (dto.images) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.createMany({
          data: dto.images.map((img, index) => ({
            productId: id,
            url: img.url,
            altText: img.altText ? sanitizeText(img.altText) : name,
            sortOrder: img.sortOrder ?? index,
            isPrimary: img.isPrimary ?? index === 0,
          })),
        });
      }

      if (dto.variants) {
        const incomingLabels = dto.variants.map((v) => sanitizeText(v.weightLabel));
        await tx.productVariant.deleteMany({
          where: {
            productId: id,
            weightLabel: { notIn: incomingLabels },
          },
        });

        for (const v of dto.variants) {
          const weightLabel = sanitizeText(v.weightLabel);
          await tx.productVariant.upsert({
            where: { productId_weightLabel: { productId: id, weightLabel } },
            create: {
              productId: id,
              weightLabel,
              weightGrams: v.weightGrams,
              sku: sanitizeText(v.sku),
              regularPrice: v.regularPrice,
              salePrice: v.salePrice ?? null,
              stock: v.stock,
              isActive: v.isActive ?? true,
            },
            update: {
              weightGrams: v.weightGrams,
              sku: sanitizeText(v.sku),
              regularPrice: v.regularPrice,
              salePrice: v.salePrice ?? null,
              stock: v.stock,
              isActive: v.isActive ?? true,
            },
          });
        }
      }

      return tx.product.update({
        where: { id },
        data: {
          name,
          slug,
          shortDescription: dto.shortDescription
            ? sanitizeText(dto.shortDescription)
            : existing.shortDescription,
          fullDescription: dto.fullDescription
            ? sanitizeText(dto.fullDescription)
            : existing.fullDescription,
          sku: dto.sku ? sanitizeText(dto.sku) : existing.sku,
          categoryId: dto.categoryId ?? existing.categoryId,
          ingredients: dto.ingredients ? sanitizeText(dto.ingredients) : existing.ingredients,
          usageInstructions: dto.usageInstructions
            ? sanitizeText(dto.usageInstructions)
            : existing.usageInstructions,
          storageInstructions: dto.storageInstructions
            ? sanitizeText(dto.storageInstructions)
            : existing.storageInstructions,
          isFeatured: dto.isFeatured ?? existing.isFeatured,
          isBestseller: dto.isBestseller ?? existing.isBestseller,
          isActive: dto.isActive ?? existing.isActive,
          metaTitle:
            dto.metaTitle !== undefined
              ? dto.metaTitle
                ? sanitizeText(dto.metaTitle)
                : null
              : existing.metaTitle,
          metaDescription:
            dto.metaDescription !== undefined
              ? dto.metaDescription
                ? sanitizeText(dto.metaDescription)
                : null
              : existing.metaDescription,
        },
        include: {
          category: true,
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
          variants: { orderBy: { weightGrams: 'asc' } },
        },
      });
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found');
    await this.prisma.product.delete({ where: { id } });
    return { message: 'Product deleted' };
  }
}
