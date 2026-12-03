import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Headers,
  Injectable,
  Module,
  NotFoundException,
  Post,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { IsString } from 'class-validator';
import * as crypto from 'crypto';
import Razorpay from 'razorpay';
import { AuthUserPayload, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/roles.decorator';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';

export class CreateRazorpayOrderDto {
  @ApiProperty()
  @IsString()
  orderId: string;
}

export class VerifyRazorpayPaymentDto {
  @ApiProperty()
  @IsString()
  orderId: string;

  @ApiProperty()
  @IsString()
  razorpayOrderId: string;

  @ApiProperty()
  @IsString()
  razorpayPaymentId: string;

  @ApiProperty()
  @IsString()
  razorpaySignature: string;
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Resolves active Razorpay credentials from StoreSettings (configured via Admin Dashboard)
   * with fallback to backend .env environment variables.
   */
  private async resolveRazorpayConfig() {
    const settings = await this.prisma.storeSettings.findUnique({ where: { id: 'default' } });
    const enabled = settings?.razorpayEnabled ?? true;
    const keyId = settings?.razorpayKeyId || this.configService.get<string>('RAZORPAY_KEY_ID') || '';
    const keySecret =
      settings?.razorpayKeySecret || this.configService.get<string>('RAZORPAY_KEY_SECRET') || '';
    const webhookSecret =
      settings?.razorpayWebhookSecret ||
      this.configService.get<string>('RAZORPAY_WEBHOOK_SECRET') ||
      '';

    return { enabled, keyId, keySecret, webhookSecret };
  }

  async createRazorpayOrder(userId: string, orderId: string) {
    const { enabled, keyId, keySecret } = await this.resolveRazorpayConfig();
    if (!enabled) {
      throw new ServiceUnavailableException('Razorpay payments are currently disabled in store settings.');
    }
    if (!keyId || !keySecret) {
      throw new ServiceUnavailableException(
        'Razorpay API keys are not configured. Add them in Admin Dashboard → Shipping, Tax & Store Settings or backend/.env.',
      );
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Access denied');
    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestException('Order has already been paid');
    }

    const amountPaise = Math.round(Number(order.totalAmount) * 100);
    const rpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: {
        orderId: order.id,
        orderNumber: order.orderNumber,
      },
    });

    await this.prisma.order.update({
      where: { id: order.id },
      data: { razorpayOrderId: rpOrder.id },
    });

    return {
      keyId,
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      orderNumber: order.orderNumber,
    };
  }

  async verifyRazorpayPayment(userId: string, dto: VerifyRazorpayPaymentDto) {
    const { keySecret } = await this.resolveRazorpayConfig();
    if (!keySecret) {
      throw new ServiceUnavailableException('Razorpay verification secret is not configured');
    }

    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { user: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Access denied');

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${dto.razorpayOrderId}|${dto.razorpayPaymentId}`)
      .digest('hex');

    if (expectedSignature !== dto.razorpaySignature) {
      await this.prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: PaymentStatus.FAILED },
      });
      throw new BadRequestException('Invalid Razorpay payment signature');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: PaymentStatus.PAID,
          orderStatus: OrderStatus.CONFIRMED,
          razorpayOrderId: dto.razorpayOrderId,
          razorpayPaymentId: dto.razorpayPaymentId,
          razorpaySignature: dto.razorpaySignature,
        },
        include: { items: true },
      });

      const cart = await tx.cart.findUnique({ where: { userId } });
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }
      return updatedOrder;
    });

    await this.mailService.sendOrderConfirmation(
      order.user.email,
      order.user.name,
      order.orderNumber,
      Number(order.totalAmount),
    );

    return { verified: true, order: updated };
  }

  async handleWebhook(signature: string | undefined, payload: any) {
    const { webhookSecret } = await this.resolveRazorpayConfig();
    if (!webhookSecret || !signature) {
      throw new BadRequestException('Webhook signature verification failed');
    }

    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(payload))
      .digest('hex');

    if (expected !== signature) {
      throw new BadRequestException('Invalid webhook signature');
    }

    if (payload.event === 'payment.captured') {
      const rpOrderId = payload.payload?.payment?.entity?.order_id;
      const rpPaymentId = payload.payload?.payment?.entity?.id;
      if (rpOrderId) {
        await this.prisma.order.updateMany({
          where: { razorpayOrderId: rpOrderId },
          data: {
            paymentStatus: PaymentStatus.PAID,
            orderStatus: OrderStatus.CONFIRMED,
            razorpayPaymentId: rpPaymentId || undefined,
          },
        });
      }
    }

    return { received: true };
  }
}

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @ApiBearerAuth()
  @Post('razorpay/create-order')
  @ApiOperation({ summary: 'Create a Razorpay order for checkout' })
  createOrder(@CurrentUser() user: AuthUserPayload, @Body() dto: CreateRazorpayOrderDto) {
    return this.paymentsService.createRazorpayOrder(user.sub, dto.orderId);
  }

  @ApiBearerAuth()
  @Post('razorpay/verify')
  @ApiOperation({ summary: 'Verify Razorpay payment signature (HMAC-SHA256)' })
  verify(@CurrentUser() user: AuthUserPayload, @Body() dto: VerifyRazorpayPaymentDto) {
    return this.paymentsService.verifyRazorpayPayment(user.sub, dto);
  }

  @Public()
  @Post('razorpay/webhook')
  @ApiOperation({ summary: 'Handle Razorpay payment webhooks' })
  webhook(
    @Headers('x-razorpay-signature') signature: string | undefined,
    @Body() payload: any,
  ) {
    return this.paymentsService.handleWebhook(signature, payload);
  }
}

@Module({
  controllers: [PaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
