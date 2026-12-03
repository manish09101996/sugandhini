'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { AssetImage } from '@/components/AssetImage';
import { GoldDivider } from '@/components/MotionPrimitives';
import { useStore } from '@/context/StoreContext';
import { couponsApi } from '@/lib/api';
import { formatINR, getEffectivePrice } from '@/lib/format';

export default function CartPage() {
  const {
    user,
    cart,
    couponCode,
    setCouponCode,
    refreshCart,
    updateCartQuantity,
    removeCartItem,
    settings,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState(couponCode);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [localDiscount, setLocalDiscount] = useState(0);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    try {
      const res = await couponsApi.validate(code, cart.summary.subtotal);
      setCouponCode(res.code);
      setLocalDiscount(res.discountAmount);
      if (user) {
        await refreshCart(res.code);
      }
      showToast(`Coupon ${res.code} applied — you save ${formatINR(res.discountAmount)}`);
    } catch (err: any) {
      showToast(err.message || 'Invalid coupon code', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponCode('');
    setCouponInput('');
    setLocalDiscount(0);
    if (user) {
      await refreshCart('');
    }
    showToast('Coupon removed', 'info');
  };

  const displayDiscount = user ? cart.summary.discountAmount : localDiscount;
  const discountedSubtotal = Math.max(0, cart.summary.subtotal - displayDiscount);
  const taxRate = Number(settings?.taxRatePercent || 5);
  const displayTax = user
    ? cart.summary.taxAmount
    : Number(((discountedSubtotal * taxRate) / 100).toFixed(2));
  const freeThreshold = Number(settings?.freeShippingThreshold || 799);
  const displayShipping = user
    ? cart.summary.shippingCharge
    : discountedSubtotal >= freeThreshold || discountedSubtotal === 0
      ? 0
      : Number(settings?.shippingFlatRate || 69);
  const displayTotal = user
    ? cart.summary.totalAmount
    : Number((discountedSubtotal + displayShipping + displayTax).toFixed(2));

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="luxury-card p-12">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold-brand/40 bg-emerald-brand/5 text-emerald-brand">
            <ShoppingBag className="h-8 w-8 text-gold-muted" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
            Your Shopping Cart is Empty
          </h1>
          <p className="mt-3 text-sm text-charcoal-muted max-w-md mx-auto">
            Add single-origin whole spices, cold-ground powders, or blended masalas to begin your order.
          </p>
          <Link href="/shop" className="btn-gold mt-7">
            Browse Sugandhini Spices <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <h1 className="font-serif text-4xl font-bold text-emerald-brand">Your Spice Cart</h1>
        <GoldDivider className="my-3" />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => {
            const unitPrice = getEffectivePrice(item.variant);
            return (
              <div
                key={item.id}
                className="luxury-card p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
              >
                <Link
                  href={`/products/${item.product.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-gold-brand/20 bg-cream-warm p-2"
                >
                  <AssetImage
                    src={item.product.images[0]?.url}
                    alt={item.product.name}
                    fit="contain"
                    className="h-full w-full"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="font-serif text-xl font-bold text-emerald-brand hover:underline"
                  >
                    {item.product.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-charcoal-muted">
                    <span className="rounded-full bg-emerald-brand/10 px-2.5 py-0.5 font-semibold text-emerald-brand">
                      Pack: {item.variant.weightLabel}
                    </span>
                    <span>Unit: {formatINR(unitPrice)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="inline-flex items-center rounded-full border border-emerald-brand/20 bg-white">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                      className="px-3 py-1.5 text-emerald-brand hover:bg-emerald-brand/5 rounded-l-full"
                      aria-label="Decrease"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-3 text-sm font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                      className="px-3 py-1.5 text-emerald-brand hover:bg-emerald-brand/5 rounded-r-full"
                      aria-label="Increase"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="text-base font-bold text-emerald-brand min-w-[75px] text-right">
                    {formatINR(unitPrice * item.quantity)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeCartItem(item.id)}
                    className="p-2 text-charcoal-muted hover:text-red-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4 space-y-5">
          <div className="luxury-card p-6 space-y-5">
            <h2 className="font-serif text-2xl font-bold text-emerald-brand">Order Summary</h2>

            {/* Coupon Box */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-emerald-brand flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-gold-muted" /> Promo Coupon
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. PURE10)"
                  className="input-luxury py-2 text-xs uppercase"
                />
                <button
                  type="submit"
                  disabled={applyingCoupon}
                  className="btn-outline py-2 px-4 text-xs shrink-0"
                >
                  {applyingCoupon ? '...' : 'Apply'}
                </button>
              </div>
              {couponCode && (
                <div className="flex items-center justify-between rounded-lg bg-emerald-brand/10 px-3 py-1.5 text-xs font-semibold text-emerald-brand">
                  <span>Applied: {couponCode}</span>
                  <button type="button" onClick={handleRemoveCoupon} aria-label="Remove coupon">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-2.5 border-t border-gold-brand/20 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-charcoal-muted">Subtotal</span>
                <span className="font-semibold">{formatINR(cart.summary.subtotal)}</span>
              </div>
              {displayDiscount > 0 && (
                <div className="flex justify-between text-emerald-soft font-semibold">
                  <span>Coupon Discount</span>
                  <span>-{formatINR(displayDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-charcoal-muted">Shipping</span>
                <span className="font-semibold">
                  {displayShipping === 0 ? 'FREE' : formatINR(displayShipping)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal-muted">GST ({taxRate}%)</span>
                <span className="font-semibold">{formatINR(displayTax)}</span>
              </div>
              <div className="flex justify-between border-t border-gold-brand/30 pt-3 text-base font-bold text-emerald-brand">
                <span>Total</span>
                <span>{formatINR(displayTotal)}</span>
              </div>
            </div>

            <Link href="/checkout" className="btn-gold w-full">
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/shop" className="btn-outline w-full py-2.5 text-xs">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
