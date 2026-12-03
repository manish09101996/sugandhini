'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, FileText, Package, Truck } from 'lucide-react';
import { GoldDivider } from '@/components/MotionPrimitives';
import { useStore } from '@/context/StoreContext';
import { ordersApi } from '@/lib/api';
import { formatINR } from '@/lib/format';
import type { Order } from '@/types';

const STATUS_BADGE: Record<Order['orderStatus'], string> = {
  PENDING: 'bg-amber-100 text-amber-900',
  CONFIRMED: 'bg-blue-100 text-blue-900',
  PROCESSING: 'bg-indigo-100 text-indigo-900',
  SHIPPED: 'bg-purple-100 text-purple-900',
  DELIVERED: 'bg-emerald-brand text-gold-light',
  CANCELLED: 'bg-red-100 text-red-900',
};

export default function OrdersPage() {
  const { user, authLoading } = useStore();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login?redirect=/orders');
      return;
    }
    if (user) {
      ordersApi
        .myOrders()
        .then(setOrders)
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center font-serif text-xl text-emerald-brand">
        Loading Your Orders...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
          Order History &amp; Tracking
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-emerald-brand">My Orders</h1>
        <GoldDivider className="my-3" />
      </div>

      {orders.length === 0 ? (
        <div className="luxury-card p-12 text-center">
          <Package className="mx-auto h-12 w-12 text-gold-muted mb-4" />
          <h2 className="font-serif text-2xl font-bold text-emerald-brand">No Orders Yet</h2>
          <p className="mt-2 text-sm text-charcoal-muted">
            Once you place an order, you can track shipping and download GST invoices here.
          </p>
          <Link href="/shop" className="btn-gold mt-6">
            Start Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div key={order.id} className="luxury-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gold-brand/20 pb-4">
                <div>
                  <p className="text-xs text-charcoal-muted">
                    Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                  </p>
                  <h2 className="font-serif text-xl font-bold text-emerald-brand">
                    Order #{order.orderNumber}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      STATUS_BADGE[order.orderStatus]
                    }`}
                  >
                    {order.orderStatus}
                  </span>
                  <span className="rounded-full border border-gold-brand/40 px-3 py-1 text-xs font-semibold text-emerald-brand">
                    {order.paymentMethod} • {order.paymentStatus}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 text-sm">
                  <p className="text-charcoal-brand">
                    {order.items.map((i) => `${i.productName} (${i.weightLabel}) × ${i.quantity}`).join(', ')}
                  </p>
                  {order.trackingNumber && (
                    <p className="text-xs text-emerald-brand flex items-center gap-1.5 font-medium">
                      <Truck className="h-3.5 w-3.5 text-gold-muted" />
                      {order.shippingCarrier || 'Courier'}: {order.trackingNumber}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="text-xs text-charcoal-muted">Total</p>
                    <p className="text-lg font-bold text-emerald-brand">
                      {formatINR(order.totalAmount)}
                    </p>
                  </div>
                  <Link href={`/orders/${order.id}`} className="btn-primary py-2 px-4 text-xs">
                    <FileText className="h-3.5 w-3.5" /> Track &amp; Invoice
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
