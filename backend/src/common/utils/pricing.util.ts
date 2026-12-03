import { Coupon, DiscountType, StoreSettings } from '@prisma/client';

export interface PricedLineItem {
  unitPrice: number;
  quantity: number;
}

export interface OrderPricingSummary {
  subtotal: number;
  discountAmount: number;
  shippingCharge: number;
  codFee: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
}

export function computeCouponDiscount(subtotal: number, coupon: Coupon | null): number {
  if (!coupon || !coupon.isActive) return 0;
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return 0;
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) return 0;
  if (subtotal < Number(coupon.minOrderAmount)) return 0;

  let discount = 0;
  if (coupon.discountType === DiscountType.PERCENTAGE) {
    discount = (subtotal * Number(coupon.discountValue)) / 100;
    if (coupon.maxDiscountAmount !== null) {
      discount = Math.min(discount, Number(coupon.maxDiscountAmount));
    }
  } else {
    discount = Number(coupon.discountValue);
  }
  return Math.min(Number(discount.toFixed(2)), subtotal);
}

/**
 * Computes deterministic server-side totals from cart items, optional coupon,
 * store shipping/tax settings, and payment method.
 */
export function computeOrderTotals(
  items: PricedLineItem[],
  settings: StoreSettings,
  coupon: Coupon | null = null,
  paymentMethod: 'RAZORPAY' | 'COD' = 'RAZORPAY',
): OrderPricingSummary {
  const subtotal = Number(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2),
  );
  const discountAmount = computeCouponDiscount(subtotal, coupon);
  const discountedSubtotal = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));

  const freeThreshold = Number(settings.freeShippingThreshold);
  const flatShipping = Number(settings.shippingFlatRate);
  const shippingCharge =
    discountedSubtotal === 0 || discountedSubtotal >= freeThreshold ? 0 : flatShipping;

  const codFee =
    paymentMethod === 'COD' && settings.codEnabled && discountedSubtotal > 0
      ? Number(settings.codFee)
      : 0;

  const taxRate = Number(settings.taxRatePercent);
  // Indian GST on packaged spices is typically 5% calculated on discounted taxable value
  const taxAmount = Number(((discountedSubtotal * taxRate) / 100).toFixed(2));
  const totalAmount = Number(
    (discountedSubtotal + shippingCharge + codFee + taxAmount).toFixed(2),
  );

  return {
    subtotal,
    discountAmount,
    shippingCharge: Number((shippingCharge + codFee).toFixed(2)),
    codFee,
    taxRate,
    taxAmount,
    totalAmount,
  };
}
