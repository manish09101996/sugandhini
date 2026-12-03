import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { sanitizeText } from '../common/utils/sanitize.util';
import { CreateReviewDto } from './dto/reviews.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicHighlights() {
    return this.prisma.review.findMany({
      where: { isApproved: true, rating: { gte: 4 } },
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: {
        user: { select: { id: true, name: true } },
        product: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async getAllAdmin() {
    return this.prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        product: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async upsertReview(userId: string, dto: CreateReviewDto) {
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product) throw new NotFoundException('Product not found');

    // Check if customer has purchased this product
    const deliveredOrder = await this.prisma.order.findFirst({
      where: {
        userId,
        orderStatus: { in: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] },
        items: { some: { productId: dto.productId } },
      },
    });

    const review = await this.prisma.review.upsert({
      where: { productId_userId: { productId: dto.productId, userId } },
      create: {
        productId: dto.productId,
        userId,
        rating: dto.rating,
        title: dto.title ? sanitizeText(dto.title) : null,
        comment: sanitizeText(dto.comment),
        isVerifiedPurchase: Boolean(deliveredOrder),
        isApproved: true,
      },
      update: {
        rating: dto.rating,
        title: dto.title ? sanitizeText(dto.title) : null,
        comment: sanitizeText(dto.comment),
        isVerifiedPurchase: Boolean(deliveredOrder),
      },
      include: { user: { select: { id: true, name: true } } },
    });

    await this.recalculateProductRating(dto.productId);
    return review;
  }

  async moderate(id: string, isApproved: boolean) {
    const existing = await this.prisma.review.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Review not found');

    const updated = await this.prisma.review.update({
      where: { id },
      data: { isApproved },
    });
    await this.recalculateProductRating(existing.productId);
    return updated;
  }

  async remove(id: string) {
    const existing = await this.prisma.review.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Review not found');

    await this.prisma.review.delete({ where: { id } });
    await this.recalculateProductRating(existing.productId);
    return { message: 'Review deleted' };
  }

  private async recalculateProductRating(productId: string) {
    const agg = await this.prisma.review.aggregate({
      where: { productId, isApproved: true },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await this.prisma.product.update({
      where: { id: productId },
      data: {
        averageRating: Number((agg._avg.rating || 0).toFixed(2)),
        reviewCount: agg._count.rating,
      },
    });
  }
}
