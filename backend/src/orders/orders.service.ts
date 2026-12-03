import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { computeOrderTotals } from '../common/utils/pricing.util';
import { sanitizeText } from '../common/utils/sanitize.util';
import { MailService } from '../mail/mail.service';
import { CreateOrderDto, OrderQueryDto, UpdateOrderAdminDto } from './dto/orders.dto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async createOrder(userId: string, dto: CreateOrderDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Customer account not found');

    let settings = await this.prisma.storeSettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await this.prisma.storeSettings.create({ data: { id: 'default' } });
    }

    if (dto.paymentMethod === PaymentMethod.COD && !settings.codEnabled) {
      throw new BadRequestException('Cash on Delivery is currently disabled');
    }

    // Resolve delivery address
    let addressSnapshot: Record<string, any>;
    if (dto.addressId) {
      const saved = await this.prisma.address.findFirst({
        where: { id: dto.addressId, userId },
      });
      if (!saved) throw new NotFoundException('Selected delivery address not found');
      addressSnapshot = {
        fullName: saved.fullName,
        phone: saved.phone,
        line1: saved.line1,
        line2: saved.line2,
        city: saved.city,
        state: saved.state,
        postalCode: saved.postalCode,
        country: saved.country,
      };
    } else if (dto.shippingAddress) {
      addressSnapshot = {
        fullName: sanitizeText(dto.shippingAddress.fullName),
        phone: sanitizeText(dto.shippingAddress.phone),
        line1: sanitizeText(dto.shippingAddress.line1),
        line2: dto.shippingAddress.line2 ? sanitizeText(dto.shippingAddress.line2) : null,
        city: sanitizeText(dto.shippingAddress.city),
        state: sanitizeText(dto.shippingAddress.state),
        postalCode: sanitizeText(dto.shippingAddress.postalCode),
        country: dto.shippingAddress.country ? sanitizeText(dto.shippingAddress.country) : 'India',
      };
      if (dto.saveAddress) {
        await this.prisma.address.create({
          data: {
            userId,
            label: 'Checkout Address',
            fullName: addressSnapshot.fullName,
            phone: addressSnapshot.phone,
            line1: addressSnapshot.line1,
            line2: addressSnapshot.line2,
            city: addressSnapshot.city,
            state: addressSnapshot.state,
            postalCode: addressSnapshot.postalCode,
            country: addressSnapshot.country,
          },
        });
      }
    } else {
      throw new BadRequestException('Please provide a delivery address');
    }

    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: { include: { images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] } } },
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Your cart is empty');
    }

    for (const item of cart.items) {
      if (!item.product.isActive || !item.variant.isActive) {
        throw new BadRequestException(`${item.product.name} (${item.variant.weightLabel}) is unavailable`);
      }
      if (item.variant.stock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for ${item.product.name} (${item.variant.weightLabel})`,
        );
      }
    }

    const coupon = dto.couponCode
      ? await this.prisma.coupon.findUnique({
          where: { code: dto.couponCode.toUpperCase().trim() },
        })
      : null;

    const pricedItems = cart.items.map((item) => ({
      unitPrice: Number(item.variant.salePrice ?? item.variant.regularPrice),
      quantity: item.quantity,
    }));

    const totals = computeOrderTotals(pricedItems, settings, coupon, dto.paymentMethod);
    const appliedCouponCode = coupon && totals.discountAmount > 0 ? coupon.code : null;
    const orderNumber = `SUG-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const order = await this.prisma.$transaction(async (tx) => {
      for (const item of cart.items) {
        const updated = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count === 0) {
          throw new BadRequestException(
            `Stock changed for ${item.product.name} (${item.variant.weightLabel}). Please refresh cart.`,
          );
        }
      }

      if (appliedCouponCode && coupon) {
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const created = await tx.order.create({
        data: {
          orderNumber,
          userId,
          addressSnapshot,
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          couponCode: appliedCouponCode,
          shippingCharge: totals.shippingCharge,
          taxAmount: totals.taxAmount,
          taxRate: totals.taxRate,
          totalAmount: totals.totalAmount,
          paymentMethod: dto.paymentMethod,
          paymentStatus: PaymentStatus.PENDING,
          orderStatus:
            dto.paymentMethod === PaymentMethod.COD ? OrderStatus.CONFIRMED : OrderStatus.PENDING,
          notes: dto.notes ? sanitizeText(dto.notes) : null,
          items: {
            create: cart.items.map((item) => {
              const unitPrice = Number(item.variant.salePrice ?? item.variant.regularPrice);
              return {
                productId: item.productId,
                variantId: item.variantId,
                productName: item.product.name,
                productSlug: item.product.slug,
                weightLabel: item.variant.weightLabel,
                sku: item.variant.sku,
                imageUrl: item.product.images[0]?.url || null,
                unitPrice,
                quantity: item.quantity,
                totalPrice: Number((unitPrice * item.quantity).toFixed(2)),
              };
            }),
          },
        },
        include: { items: true },
      });

      // Clear cart immediately for COD orders; for Razorpay, cleared upon payment verification
      if (dto.paymentMethod === PaymentMethod.COD) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }

      return created;
    });

    if (dto.paymentMethod === PaymentMethod.COD) {
      await this.mailService.sendOrderConfirmation(
        user.email,
        user.name,
        order.orderNumber,
        Number(order.totalAmount),
      );
    }

    return order;
  }

  async findMyOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
  }

  async findOrderById(userId: string, role: 'CUSTOMER' | 'ADMIN', id: string) {
    const order = await this.prisma.order.findFirst({
      where: { OR: [{ id }, { orderNumber: id }] },
      include: {
        items: true,
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (role !== 'ADMIN' && order.userId !== userId) {
      throw new ForbiddenException('You cannot access this order');
    }
    return order;
  }

  async getInvoiceData(userId: string, role: 'CUSTOMER' | 'ADMIN', id: string) {
    const order = await this.findOrderById(userId, role, id);
    const settings = await this.prisma.storeSettings.findUnique({ where: { id: 'default' } });

    return {
      invoiceNumber: `INV-${order.orderNumber}`,
      issuedAt: order.createdAt,
      seller: {
        name: settings?.storeName || 'Sugandhini Spices',
        address: settings?.businessAddress || '42 Spice Heritage Lane, Unjha, Gujarat, India',
        gstNumber: settings?.gstNumber || '24AABCS1429B1Z5',
        email: settings?.supportEmail || 'care@sugandhinispices.com',
        phone: settings?.supportPhone || '+91 98765 43210',
      },
      order,
    };
  }

  async findAllAdmin(query: OrderQueryDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 25, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {
      ...(query.status ? { orderStatus: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { orderNumber: { contains: query.search, mode: 'insensitive' } },
              { user: { name: { contains: query.search, mode: 'insensitive' } } },
              { user: { email: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      items,
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async updateOrderAdmin(id: string, dto: UpdateOrderAdminDto) {
    const existing = await this.prisma.order.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!existing) throw new NotFoundException('Order not found');

    const updated = await this.prisma.order.update({
      where: { id },
      data: {
        orderStatus: dto.orderStatus ?? existing.orderStatus,
        paymentStatus: dto.paymentStatus ?? existing.paymentStatus,
        shippingCarrier:
          dto.shippingCarrier !== undefined
            ? dto.shippingCarrier
              ? sanitizeText(dto.shippingCarrier)
              : null
            : existing.shippingCarrier,
        trackingNumber:
          dto.trackingNumber !== undefined
            ? dto.trackingNumber
              ? sanitizeText(dto.trackingNumber)
              : null
            : existing.trackingNumber,
      },
      include: { items: true, user: { select: { id: true, name: true, email: true, phone: true } } },
    });

    if (dto.orderStatus && dto.orderStatus !== existing.orderStatus) {
      await this.mailService.sendOrderStatusUpdate(
        existing.user.email,
        existing.user.name,
        existing.orderNumber,
        dto.orderStatus,
        updated.trackingNumber,
      );
    }

    return updated;
  }
}
