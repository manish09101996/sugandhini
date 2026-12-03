'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Plus,
  Truck,
} from 'lucide-react';
import { GoldDivider } from '@/components/MotionPrimitives';
import { useStore } from '@/context/StoreContext';
import { ordersApi, paymentsApi, usersApi } from '@/lib/api';
import { formatINR, getEffectivePrice } from '@/lib/format';
import type { Address, Order } from '@/types';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export default function CheckoutPage() {
  const {
    user,
    authLoading,
    cart,
    couponCode,
    refreshCart,
    settings,
    showToast,
  } = useStore();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [saveAddress, setSaveAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD'>('RAZORPAY');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const [newAddress, setNewAddress] = useState({
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  useEffect(() => {
    if (!user) return;
    usersApi
      .getAddresses()
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      })
      .catch(() => setUseNewAddress(true));
  }, [user]);

  useEffect(() => {
    if (user) {
      refreshCart(couponCode, paymentMethod);
    }
  }, [paymentMethod, couponCode, user, refreshCart]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center font-serif text-xl text-emerald-brand">
        Preparing Secure Checkout...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="luxury-card p-10 space-y-5">
          <Lock className="mx-auto h-10 w-10 text-gold-muted" />
          <h1 className="font-serif text-3xl font-bold text-emerald-brand">
            Sign In to Complete Checkout
          </h1>
          <p className="text-sm text-charcoal-muted">
            Your spice bag will be preserved automatically when you sign in or create an account.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/login?redirect=/checkout" className="btn-gold">
              Sign In
            </Link>
            <Link href="/register?redirect=/checkout" className="btn-outline">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="luxury-card p-8 sm:p-12 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-brand text-gold-light">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
            Order Confirmed
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
            Thank You for Ordering, {user.name.split(' ')[0]}!
          </h1>
          <p className="text-sm text-charcoal-muted">
            Your order <strong className="text-emerald-brand">#{confirmedOrder.orderNumber}</strong>{' '}
            has been received. A confirmation email has been queued for{' '}
            <strong>{user.email}</strong>.
          </p>

          <div className="rounded-2xl border border-gold-brand/30 bg-cream-warm/60 p-5 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-charcoal-muted">Payment Method</span>
              <span className="font-semibold text-emerald-brand">
                {confirmedOrder.paymentMethod === 'RAZORPAY'
                  ? 'Razorpay Online'
                  : 'Cash on Delivery'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-charcoal-muted">Payment Status</span>
              <span className="font-semibold text-emerald-brand">
                {confirmedOrder.paymentStatus}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-charcoal-muted">Total Paid / Payable</span>
              <span className="font-bold text-emerald-brand">
                {formatINR(confirmedOrder.totalAmount)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-4 pt-3">
            <Link href={`/orders/${confirmedOrder.id}`} className="btn-primary">
              View Order &amp; Download Invoice
            </Link>
            <Link href="/shop" className="btn-outline">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="luxury-card p-10 space-y-4">
          <h1 className="font-serif text-3xl font-bold text-emerald-brand">Your Cart is Empty</h1>
          <Link href="/shop" className="btn-primary">
            Shop Spices
          </Link>
        </div>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload: any = {
        paymentMethod,
        couponCode: couponCode || undefined,
        notes: notes || undefined,
      };

      if (!useNewAddress && selectedAddressId) {
        payload.addressId = selectedAddressId;
      } else {
        if (
          !newAddress.fullName ||
          !newAddress.phone ||
          !newAddress.line1 ||
          !newAddress.city ||
          !newAddress.state ||
          !newAddress.postalCode
        ) {
          showToast('Please complete all required delivery address fields', 'error');
          setSubmitting(false);
          return;
        }
        payload.shippingAddress = newAddress;
        payload.saveAddress = saveAddress;
      }

      const createdOrder = await ordersApi.create(payload);

      if (paymentMethod === 'COD') {
        await refreshCart();
        setConfirmedOrder(createdOrder);
        showToast('Order placed successfully!');
        return;
      }

      // Razorpay Flow
      const rpInit = await paymentsApi.createRazorpayOrder(createdOrder.id);

      if (!window.Razorpay) {
        showToast('Razorpay SDK failed to load. Please refresh and try again.', 'error');
        return;
      }

      const options = {
        key: rpInit.keyId,
        amount: rpInit.amount,
        currency: rpInit.currency,
        name: 'Sugandhini Spices',
        description: `Order #${rpInit.orderNumber}`,
        order_id: rpInit.razorpayOrderId,
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.phone || newAddress.phone || '',
        },
        theme: { color: '#003B1F' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verification = await paymentsApi.verifyRazorpay({
              orderId: createdOrder.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            await refreshCart();
            setConfirmedOrder(verification.order);
            showToast('Payment verified & order confirmed!');
          } catch (err: any) {
            showToast(err.message || 'Payment verification failed', 'error');
          }
        },
        modal: {
          ondismiss: () => {
            showToast('Payment window closed. Your order remains pending.', 'info');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      showToast(err.message || 'Unable to place order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h1 className="font-serif text-4xl font-bold text-emerald-brand">Secure Checkout</h1>
          <GoldDivider className="my-3" />
        </div>

        <form onSubmit={handlePlaceOrder} className="grid gap-8 lg:grid-cols-12">
          {/* Left Column: Address & Payment */}
          <div className="lg:col-span-7 space-y-6">
            {/* Delivery Address */}
            <div className="luxury-card p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-bold text-emerald-brand flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-gold-muted" /> Delivery Address
                </h2>
                {addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setUseNewAddress(!useNewAddress)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-brand hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {useNewAddress ? 'Use Saved Address' : 'Add New Address'}
                  </button>
                )}
              </div>

              {!useNewAddress && addresses.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`cursor-pointer rounded-xl border p-4 transition ${
                        selectedAddressId === addr.id
                          ? 'border-gold-brand bg-cream-warm/70 ring-1 ring-gold-brand'
                          : 'border-emerald-brand/20 bg-white hover:border-gold-brand'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-brand">
                          {addr.label}
                        </span>
                        <input
                          type="radio"
                          name="addressId"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="text-emerald-brand focus:ring-gold-brand"
                        />
                      </div>
                      <p className="text-sm font-bold text-emerald-brand">{addr.fullName}</p>
                      <p className="text-xs text-charcoal-muted mt-1">
                        {addr.line1}
                        {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state} —{' '}
                        {addr.postalCode}
                      </p>
                      <p className="text-xs text-charcoal-muted mt-1">Phone: {addr.phone}</p>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Recipient Full Name *"
                    value={newAddress.fullName}
                    onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                    className="input-luxury"
                  />
                  <input
                    required
                    placeholder="Mobile Number *"
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                    className="input-luxury"
                  />
                  <input
                    required
                    placeholder="House / Flat / Street Address *"
                    value={newAddress.line1}
                    onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                    className="input-luxury sm:col-span-2"
                  />
                  <input
                    placeholder="Landmark / Apartment (Optional)"
                    value={newAddress.line2}
                    onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })}
                    className="input-luxury sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="City *"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="input-luxury"
                  />
                  <input
                    required
                    placeholder="State *"
                    value={newAddress.state}
                    onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                    className="input-luxury"
                  />
                  <input
                    required
                    placeholder="PIN Code *"
                    value={newAddress.postalCode}
                    onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                    className="input-luxury"
                  />
                  <input
                    placeholder="Country"
                    value={newAddress.country}
                    onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                    className="input-luxury"
                  />
                  <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-emerald-brand cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)}
                    />
                    Save this address to my account for future orders
                  </label>
                </div>
              )}
            </div>

            {/* Payment Method */}
            <div className="luxury-card p-6 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-emerald-brand flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-gold-muted" /> Payment Method
              </h2>

              <div className="space-y-3">
                {settings?.razorpayEnabled !== false && (
                  <label
                    className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                      paymentMethod === 'RAZORPAY'
                        ? 'border-gold-brand bg-cream-warm/70 ring-1 ring-gold-brand'
                        : 'border-emerald-brand/20 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'RAZORPAY'}
                      onChange={() => setPaymentMethod('RAZORPAY')}
                      className="mt-1"
                    />
                    <div>
                      <p className="text-sm font-bold text-emerald-brand">
                        Razorpay Secure Online Payment (UPI, Credit/Debit Cards, Net Banking)
                      </p>
                      <p className="text-xs text-charcoal-muted mt-0.5">
                        Instant payment verification with 256-bit SSL security.
                      </p>
                    </div>
                  </label>
                )}

                {settings?.codEnabled !== false && (
                  <label
                    className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                      paymentMethod === 'COD'
                        ? 'border-gold-brand bg-cream-warm/70 ring-1 ring-gold-brand'
                        : 'border-emerald-brand/20 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'COD'}
                      onChange={() => setPaymentMethod('COD')}
                      className="mt-1"
                    />
                    <div>
                      <p className="text-sm font-bold text-emerald-brand flex items-center gap-2">
                        <Truck className="h-4 w-4 text-gold-muted" />
                        Cash on Delivery (COD)
                      </p>
                      <p className="text-xs text-charcoal-muted mt-0.5">
                        Pay in cash or UPI upon delivery. Handling fee:{' '}
                        {formatINR(settings?.codFee || 30)}.
                      </p>
                    </div>
                  </label>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-brand mb-1">
                  Delivery Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gate code, preferred delivery time, or gift message..."
                  className="input-luxury"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5">
            <div className="luxury-card p-6 space-y-5 sticky top-28">
              <h2 className="font-serif text-2xl font-bold text-emerald-brand">Order Summary</h2>

              <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
                {cart.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm gap-3">
                    <div>
                      <p className="font-semibold text-emerald-brand">{item.product.name}</p>
                      <p className="text-xs text-charcoal-muted">
                        {item.variant.weightLabel} × {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-emerald-brand">
                      {formatINR(getEffectivePrice(item.variant) * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-gold-brand/20 pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-charcoal-muted">Subtotal</span>
                  <span>{formatINR(cart.summary.subtotal)}</span>
                </div>
                {cart.summary.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-soft font-semibold">
                    <span>Coupon ({couponCode})</span>
                    <span>-{formatINR(cart.summary.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-charcoal-muted">
                    Shipping {paymentMethod === 'COD' ? '& COD Handling' : ''}
                  </span>
                  <span>
                    {cart.summary.shippingCharge === 0
                      ? 'FREE'
                      : formatINR(cart.summary.shippingCharge)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal-muted">GST ({cart.summary.taxRate}%)</span>
                  <span>{formatINR(cart.summary.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-gold-brand/30 pt-3 text-lg font-bold text-emerald-brand">
                  <span>Total Payable</span>
                  <span>{formatINR(cart.summary.totalAmount)}</span>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-gold w-full py-3.5">
                {submitting
                  ? 'Processing Order...'
                  : paymentMethod === 'RAZORPAY'
                    ? `Pay ${formatINR(cart.summary.totalAmount)} with Razorpay`
                    : `Place COD Order (${formatINR(cart.summary.totalAmount)})`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
