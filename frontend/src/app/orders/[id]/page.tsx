'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Printer, Truck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { ordersApi } from '@/lib/api';
import { formatINR } from '@/lib/format';
import type { Order } from '@/types';

const TIMELINE_STEPS: Order['orderStatus'][] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
];

export default function OrderDetailInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const { user, authLoading } = useStore();
  const [invoice, setInvoice] = useState<{
    invoiceNumber: string;
    issuedAt: string;
    seller: { name: string; address: string; gstNumber: string; email: string; phone: string };
    order: Order;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && user && id) {
      ordersApi
        .getInvoice(id)
        .then(setInvoice)
        .catch((err) => setError(err.message || 'Unable to load order'));
    }
  }, [authLoading, user, id]);

  if (authLoading) {
    return <div className="py-20 text-center">Loading Order...</div>;
  }

  if (error || !invoice) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="luxury-card p-8">
          <p className="font-serif text-2xl text-emerald-brand">
            {error || 'Loading order details...'}
          </p>
          <Link href="/orders" className="btn-primary mt-5">
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  const { order, seller, invoiceNumber } = invoice;
  const currentStepIdx = TIMELINE_STEPS.indexOf(order.orderStatus);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-brand hover:text-gold-muted"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Orders
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-gold py-2.5 px-5 text-xs"
        >
          <Printer className="h-4 w-4" /> Download / Print GST Invoice
        </button>
      </div>

      {/* Tracking Timeline */}
      {order.orderStatus !== 'CANCELLED' && (
        <div className="luxury-card p-6 no-print">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-serif text-xl font-bold text-emerald-brand flex items-center gap-2">
              <Truck className="h-5 w-5 text-gold-muted" /> Order Tracking
            </h2>
            {order.trackingNumber && (
              <span className="text-xs font-semibold text-emerald-brand">
                {order.shippingCarrier || 'Courier'}: {order.trackingNumber}
              </span>
            )}
          </div>

          <div className="grid grid-cols-5 gap-2">
            {TIMELINE_STEPS.map((step, idx) => {
              const completed = idx <= currentStepIdx;
              return (
                <div key={step} className="text-center">
                  <div
                    className={`mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full border ${
                      completed
                        ? 'border-emerald-brand bg-emerald-brand text-gold-light'
                        : 'border-gold-brand/30 bg-white text-charcoal-muted'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <p
                    className={`text-[10px] sm:text-xs font-semibold ${
                      completed ? 'text-emerald-brand' : 'text-charcoal-muted'
                    }`}
                  >
                    {step}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Printable Invoice Card */}
      <div className="luxury-card bg-white p-8 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row justify-between gap-6 border-b border-gold-brand/30 pb-6">
          <div>
            <h1 className="font-serif text-3xl font-bold text-emerald-brand">{seller.name}</h1>
            <p className="text-xs text-gold-muted font-semibold italic">
              Pure Flavours, Naturally Yours.
            </p>
            <p className="mt-2 text-xs text-charcoal-muted max-w-xs">{seller.address}</p>
            <p className="text-xs text-charcoal-muted">GSTIN: {seller.gstNumber}</p>
            <p className="text-xs text-charcoal-muted">
              {seller.email} • {seller.phone}
            </p>
          </div>

          <div className="sm:text-right">
            <p className="text-xs font-bold uppercase tracking-widest text-gold-muted">
              Tax Invoice
            </p>
            <p className="font-serif text-2xl font-bold text-emerald-brand">{invoiceNumber}</p>
            <p className="text-xs text-charcoal-muted mt-1">
              Order: <strong>#{order.orderNumber}</strong>
            </p>
            <p className="text-xs text-charcoal-muted">
              Date: {new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'long' })}
            </p>
            <p className="text-xs text-charcoal-muted mt-1">
              Payment: {order.paymentMethod} ({order.paymentStatus})
            </p>
          </div>
        </div>

        {/* Shipping Address */}
        <div className="grid sm:grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gold-muted mb-1">
              Billed &amp; Shipped To
            </p>
            <p className="font-bold text-emerald-brand">{order.addressSnapshot.fullName}</p>
            <p className="text-charcoal-muted">
              {order.addressSnapshot.line1}
              {order.addressSnapshot.line2 ? `, ${order.addressSnapshot.line2}` : ''}
            </p>
            <p className="text-charcoal-muted">
              {order.addressSnapshot.city}, {order.addressSnapshot.state} —{' '}
              {order.addressSnapshot.postalCode}
            </p>
            <p className="text-charcoal-muted">Phone: {order.addressSnapshot.phone}</p>
          </div>
        </div>

        {/* Line Items */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-gold-brand/40 text-xs uppercase tracking-wider text-emerald-brand">
                <th className="py-3">Item</th>
                <th className="py-3">Pack</th>
                <th className="py-3">SKU</th>
                <th className="py-3 text-right">Qty</th>
                <th className="py-3 text-right">Unit Price</th>
                <th className="py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-brand/15">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 font-semibold text-emerald-brand">{item.productName}</td>
                  <td className="py-3">{item.weightLabel}</td>
                  <td className="py-3 text-xs text-charcoal-muted">{item.sku}</td>
                  <td className="py-3 text-right">{item.quantity}</td>
                  <td className="py-3 text-right">{formatINR(item.unitPrice)}</td>
                  <td className="py-3 text-right font-semibold">{formatINR(item.totalPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-full max-w-xs space-y-2 text-sm border-t border-gold-brand/30 pt-4">
            <div className="flex justify-between">
              <span className="text-charcoal-muted">Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            {Number(order.discountAmount) > 0 && (
              <div className="flex justify-between text-emerald-soft">
                <span>Discount ({order.couponCode})</span>
                <span>-{formatINR(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-charcoal-muted">Shipping &amp; Handling</span>
              <span>
                {Number(order.shippingCharge) === 0 ? 'FREE' : formatINR(order.shippingCharge)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-charcoal-muted">GST ({Number(order.taxRate)}%)</span>
              <span>{formatINR(order.taxAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-gold-brand/40 pt-2 text-base font-bold text-emerald-brand">
              <span>Grand Total</span>
              <span>{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
