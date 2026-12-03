import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { computeOrderTotals } from '../common/utils/pricing.util';
import { AddToCartDto, MergeCartDto } from './dto/cart.dto';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateCart(userId: string) {
    let cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          orderBy: { createdAt: 'asc' },
          include: {
            product: {
              include: {
                images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
                category: true,
              },
            },
            variant: true,
          },
        },
      },
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
                  category: true,
                },
              },
              variant: true,
            },
          },
        },
      });
    }
    return cart;
  }

  async getCartWithSummary(
    userId: string,
    couponCode?: string,
    paymentMethod: 'RAZORPAY' | 'COD' = 'RAZORPAY',
  ) {
    const cart = await this.getOrCreateCart(userId);
    const settings = await this.getStoreSettings();
    const coupon = couponCode
      ? await this.prisma.coupon.findUnique({ where: { code: couponCode.toUpperCase().trim() } })
      : null;

    const pricedItems = cart.items.map((item) => ({
      unitPrice: Number(item.variant.salePrice ?? item.variant.regularPrice),
      quantity: item.quantity,
    }));

    const summary = computeOrderTotals(pricedItems, settings, coupon, paymentMethod);
    return {
      ...cart,
      summary,
      couponApplied: coupon && summary.discountAmount > 0 ? coupon.code : null,
    };
  }

  async addItem(userId: string, dto: AddToCartDto) {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: dto.variantId, productId: dto.productId, isActive: true },
      include: { product: true },
    });
    if (!variant || !variant.product.isActive) {
      throw new NotFoundException('Product variant is unavailable');
    }
    if (variant.stock < dto.quantity) {
      throw new BadRequestException(`Only ${variant.stock} packs left in stock`);
    }

    const cart = await this.getOrCreateCart(userId);
    const existingItem = cart.items.find((i) => i.variantId === dto.variantId);

    if (existingItem) {
      const nextQty = existingItem.quantity + dto.quantity;
      if (nextQty > variant.stock) {
        throw new BadRequestException(`Maximum available stock is ${variant.stock}`);
      }
      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: nextQty },
      });
    } else {
      await this.prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: dto.productId,
          variantId: dto.variantId,
          quantity: dto.quantity,
        },
      });
    }

    return this.getCartWithSummary(userId);
  }

  async updateItem(userId: string, itemId: string, quantity: number) {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Cart item not found');

    if (quantity === 0) {
      await this.prisma.cartItem.delete({ where: { id: itemId } });
      return this.getCartWithSummary(userId);
    }

    if (quantity > item.variant.stock) {
      throw new BadRequestException(`Only ${item.variant.stock} packs available`);
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });

    return this.getCartWithSummary(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Cart item not found');

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return this.getCartWithSummary(userId);
  }

  async mergeGuestCart(userId: string, dto: MergeCartDto) {
    for (const item of dto.items) {
      try {
        await this.addItem(userId, item);
      } catch {
        // Ignore invalid/out-of-stock guest items gracefully during merge
      }
    }
    return this.getCartWithSummary(userId);
  }

  async clearCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (cart) {
      await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    }
    return this.getCartWithSummary(userId);
  }

  private async getStoreSettings() {
    let settings = await this.prisma.storeSettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await this.prisma.storeSettings.create({ data: { id: 'default' } });
    }
    return settings;
  }
}
