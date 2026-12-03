import { DiscountType, StoreSettings } from '@prisma/client';
import { computeCouponDiscount, computeOrderTotals } from './pricing.util';

const mockSettings: StoreSettings = {
  id: 'default',
  storeName: 'Sugandhini Spices',
  tagline: 'Pure Flavours, Naturally Yours.',
  announcementText: '',
  announcementActive: true,
  supportEmail: 'care@sugandhinispices.com',
  supportPhone: '+91 98765 43210',
  businessAddress: 'Unjha, Gujarat',
  gstNumber: '24AABCS1429B1Z5',
  taxRatePercent: 5 as any,
  shippingFlatRate: 69 as any,
  freeShippingThreshold: 799 as any,
  codEnabled: true,
  codFee: 30 as any,
  razorpayEnabled: true,
  razorpayKeyId: null,
  razorpayKeySecret: null,
  razorpayWebhookSecret: null,
  instagramUrl: null,
  facebookUrl: null,
  updatedAt: new Date(),
};

describe('pricing.util', () => {
  it('applies flat shipping below threshold and GST at 5%', () => {
    const totals = computeOrderTotals([{ unitPrice: 200, quantity: 2 }], mockSettings, null, 'RAZORPAY');
    expect(totals.subtotal).toBe(400);
    expect(totals.discountAmount).toBe(0);
    expect(totals.shippingCharge).toBe(69);
    expect(totals.taxAmount).toBe(20);
    expect(totals.totalAmount).toBe(489);
  });

  it('grants free shipping above threshold and adds COD fee when COD selected', () => {
    const totals = computeOrderTotals([{ unitPrice: 500, quantity: 2 }], mockSettings, null, 'COD');
    expect(totals.subtotal).toBe(1000);
    expect(totals.codFee).toBe(30);
    expect(totals.shippingCharge).toBe(30);
    expect(totals.taxAmount).toBe(50);
    expect(totals.totalAmount).toBe(1080);
  });

  it('caps percentage coupon discount at maxDiscountAmount', () => {
    const discount = computeCouponDiscount(3000, {
      id: 'c1',
      code: 'PURE10',
      description: null,
      discountType: DiscountType.PERCENTAGE,
      discountValue: 10 as any,
      minOrderAmount: 499 as any,
      maxDiscountAmount: 250 as any,
      usageLimit: null,
      usedCount: 0,
      expiresAt: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(discount).toBe(250);
  });
});
