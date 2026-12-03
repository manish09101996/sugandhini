import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { computeCouponDiscount } from '../common/utils/pricing.util';
import { sanitizeText } from '../common/utils/sanitize.util';
import { CreateCouponDto, UpdateCouponDto } from './dto/coupons.dto';

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async validateCoupon(code: string, subtotal: number) {
    const normalized = code.toUpperCase().trim();
    const coupon = await this.prisma.coupon.findUnique({ where: { code: normalized } });

    if (!coupon || !coupon.isActive) {
      throw new BadRequestException('Invalid or inactive coupon code');
    }
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      throw new BadRequestException('This coupon has expired');
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('This coupon has reached its usage limit');
    }
    if (subtotal < Number(coupon.minOrderAmount)) {
      throw new BadRequestException(
        `Minimum order of ₹${Number(coupon.minOrderAmount).toFixed(0)} required for ${coupon.code}`,
      );
    }

    const discountAmount = computeCouponDiscount(subtotal, coupon);
    return {
      valid: true,
      code: coupon.code,
      discountAmount,
      description: coupon.description,
    };
  }

  async create(dto: CreateCouponDto) {
    const code = dto.code.toUpperCase().trim();
    const existing = await this.prisma.coupon.findUnique({ where: { code } });
    if (existing) throw new ConflictException('Coupon code already exists');

    return this.prisma.coupon.create({
      data: {
        code,
        description: dto.description ? sanitizeText(dto.description) : null,
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        minOrderAmount: dto.minOrderAmount ?? 0,
        maxDiscountAmount: dto.maxDiscountAmount ?? null,
        usageLimit: dto.usageLimit ?? null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async update(id: string, dto: Partial<UpdateCouponDto>) {
    const existing = await this.prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Coupon not found');

    return this.prisma.coupon.update({
      where: { id },
      data: {
        code: dto.code ? dto.code.toUpperCase().trim() : existing.code,
        description:
          dto.description !== undefined
            ? dto.description
              ? sanitizeText(dto.description)
              : null
            : existing.description,
        discountType: dto.discountType ?? existing.discountType,
        discountValue: dto.discountValue ?? existing.discountValue,
        minOrderAmount: dto.minOrderAmount ?? existing.minOrderAmount,
        maxDiscountAmount:
          dto.maxDiscountAmount !== undefined ? dto.maxDiscountAmount : existing.maxDiscountAmount,
        usageLimit: dto.usageLimit !== undefined ? dto.usageLimit : existing.usageLimit,
        expiresAt:
          dto.expiresAt !== undefined
            ? dto.expiresAt
              ? new Date(dto.expiresAt)
              : null
            : existing.expiresAt,
        isActive: dto.isActive ?? existing.isActive,
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Coupon not found');
    await this.prisma.coupon.delete({ where: { id } });
    return { message: 'Coupon deleted' };
  }
}
