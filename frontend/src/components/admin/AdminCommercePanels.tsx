'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, FileText, Mail, Search, Trash2, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { adminApi, couponsApi, engagementApi, ordersApi, reviewsApi } from '@/lib/api';
import { formatINR } from '@/lib/format';
import type { Coupon, Order, Review } from '@/types';

export function AdminOrdersPanel({
  orders,
  onReload,
}: {
  orders: Order[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [trackingEdits, setTrackingEdits] = useState<
    Record<string, { carrier: string; tracking: string }>
  >({});

  const updateOrder = async (
    orderId: string,
    updates: {
      orderStatus?: Order['orderStatus'];
      paymentStatus?: Order['paymentStatus'];
      shippingCarrier?: string;
      trackingNumber?: string;
    },
  ) => {
    try {
      await ordersApi.updateStatusAdmin(orderId, updates);
      showToast('Order updated');
      await onReload();
    } catch (err: any) {
      showToast(err.message || 'Update failed', 'error');
    }
  };

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'ALL' && o.orderStatus !== statusFilter) return false;
    if (
      search &&
      !o.orderNumber.toLowerCase().includes(search.toLowerCase()) &&
      !(o.user?.name || '').toLowerCase().includes(search.toLowerCase()) &&
      !(o.user?.email || '').toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-bold text-emerald-brand">
          Orders &amp; Fulfillment ({filtered.length})
        </h2>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <input
              type="search"
              placeholder="Search order # or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-luxury py-1.5 pl-8 pr-3 text-xs w-56"
            />
            <Search className="h-3.5 w-3.5 text-charcoal-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-luxury py-1.5 text-xs w-auto font-semibold"
          >
            <option value="ALL">All Statuses</option>
            {['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map(
              (st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ),
            )}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="luxury-card p-8 text-center text-sm text-charcoal-muted bg-white">
          No orders match your filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const track = trackingEdits[order.id] || {
              carrier: order.shippingCarrier || '',
              tracking: order.trackingNumber || '',
            };
            return (
              <div key={order.id} className="luxury-card p-5 bg-white space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gold-brand/20 pb-3">
                  <div>
                    <span className="font-serif text-xl font-bold text-emerald-brand">
                      #{order.orderNumber}
                    </span>
                    <p className="text-xs text-charcoal-muted">
                      {order.user?.name} ({order.user?.email}) •{' '}
                      {new Date(order.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-emerald-brand mr-2">
                      {formatINR(order.totalAmount)}
                    </span>
                    <Link href={`/orders/${order.id}`} className="btn-outline py-1.5 px-3 text-xs">
                      <FileText className="h-3.5 w-3.5" /> Invoice
                    </Link>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-4 text-xs">
                  <div>
                    <label className="block font-semibold text-emerald-brand mb-1">
                      Order Status
                    </label>
                    <select
                      value={order.orderStatus}
                      onChange={(e) =>
                        updateOrder(order.id, {
                          orderStatus: e.target.value as Order['orderStatus'],
                        })
                      }
                      className="input-luxury py-1.5 text-xs"
                    >
                      {[
                        'PENDING',
                        'CONFIRMED',
                        'PROCESSING',
                        'SHIPPED',
                        'DELIVERED',
                        'CANCELLED',
                      ].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-emerald-brand mb-1">
                      Payment ({order.paymentMethod})
                    </label>
                    <select
                      value={order.paymentStatus}
                      onChange={(e) =>
                        updateOrder(order.id, {
                          paymentStatus: e.target.value as Order['paymentStatus'],
                        })
                      }
                      className="input-luxury py-1.5 text-xs"
                    >
                      {['PENDING', 'PAID', 'FAILED', 'REFUNDED'].map((ps) => (
                        <option key={ps} value={ps}>
                          {ps}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-emerald-brand mb-1">
                      Shipping Carrier
                    </label>
                    <input
                      placeholder="e.g. BlueDart"
                      value={track.carrier}
                      onChange={(e) =>
                        setTrackingEdits({
                          ...trackingEdits,
                          [order.id]: { ...track, carrier: e.target.value },
                        })
                      }
                      className="input-luxury py-1.5 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-emerald-brand mb-1">
                      Tracking Number
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        placeholder="AWB / Tracking ID"
                        value={track.tracking}
                        onChange={(e) =>
                          setTrackingEdits({
                            ...trackingEdits,
                            [order.id]: { ...track, tracking: e.target.value },
                          })
                        }
                        className="input-luxury py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateOrder(order.id, {
                            shippingCarrier: track.carrier,
                            trackingNumber: track.tracking,
                          })
                        }
                        className="btn-primary py-1.5 px-3 text-xs shrink-0"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-between gap-2 text-xs text-charcoal-muted border-t border-gold-brand/15 pt-2.5">
                  <span>
                    Items:{' '}
                    {order.items
                      .map((i) => `${i.productName} (${i.weightLabel}) ×${i.quantity}`)
                      .join(', ')}
                  </span>
                  <span>
                    Ship to: {order.addressSnapshot.fullName}, {order.addressSnapshot.city},{' '}
                    {order.addressSnapshot.state} — {order.addressSnapshot.postalCode}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminCouponsPanel({
  coupons,
  onReload,
}: {
  coupons: Coupon[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED',
    discountValue: 10,
    minOrderAmount: 499,
    maxDiscountAmount: 250,
    isActive: true,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await couponsApi.create(form);
      showToast('Coupon created');
      setForm({
        code: '',
        description: '',
        discountType: 'PERCENTAGE',
        discountValue: 10,
        minOrderAmount: 499,
        maxDiscountAmount: 250,
        isActive: true,
      });
      await onReload();
    } catch (err: any) {
      showToast(err.message || 'Could not create coupon', 'error');
    }
  };

  const handleToggle = async (c: Coupon) => {
    await couponsApi.update(c.id, { isActive: !c.isActive });
    await onReload();
  };

  const handleDelete = async (id: string) => {
    await couponsApi.remove(id);
    showToast('Coupon deleted', 'info');
    await onReload();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handleCreate} className="lg:col-span-4 luxury-card p-6 space-y-3 bg-white h-fit">
        <h3 className="font-serif text-xl font-bold text-emerald-brand">Create Coupon</h3>
        <input
          required
          placeholder="Code (e.g. DIWALI15)"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          className="input-luxury uppercase"
        />
        <input
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="input-luxury"
        />
        <select
          value={form.discountType}
          onChange={(e) =>
            setForm({ ...form, discountType: e.target.value as 'PERCENTAGE' | 'FIXED' })
          }
          className="input-luxury"
        >
          <option value="PERCENTAGE">Percentage (%)</option>
          <option value="FIXED">Fixed Amount (₹)</option>
        </select>
        <input
          type="number"
          required
          placeholder="Discount Value"
          value={form.discountValue}
          onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
          className="input-luxury"
        />
        <input
          type="number"
          placeholder="Minimum Order ₹"
          value={form.minOrderAmount}
          onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
          className="input-luxury"
        />
        <input
          type="number"
          placeholder="Max Discount ₹ (optional)"
          value={form.maxDiscountAmount}
          onChange={(e) => setForm({ ...form, maxDiscountAmount: Number(e.target.value) })}
          className="input-luxury"
        />
        <button type="submit" className="btn-gold w-full py-2 text-xs">
          Create Coupon
        </button>
      </form>

      <div className="lg:col-span-8 luxury-card overflow-x-auto bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gold-brand/30 bg-cream-warm/70 text-xs uppercase text-emerald-brand">
            <tr>
              <th className="p-3.5">Code</th>
              <th className="p-3.5">Discount</th>
              <th className="p-3.5">Min Order</th>
              <th className="p-3.5">Used</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold-brand/15">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5 font-bold text-emerald-brand">{c.code}</td>
                <td className="p-3.5">
                  {c.discountType === 'PERCENTAGE'
                    ? `${c.discountValue}%`
                    : formatINR(c.discountValue)}
                </td>
                <td className="p-3.5">{formatINR(c.minOrderAmount)}</td>
                <td className="p-3.5">{c.usedCount}</td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => handleToggle(c)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      c.isActive ? 'bg-emerald-brand text-gold-light' : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="text-red-700 hover:underline text-xs"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersPanel({
  customers,
  onReload,
}: {
  customers: any[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const toggleStatus = async (id: string, current: boolean) => {
    await adminApi.toggleCustomer(id, !current);
    showToast('Customer status updated');
    await onReload();
  };

  return (
    <div className="luxury-card overflow-x-auto bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-gold-brand/30 bg-cream-warm/70 text-xs uppercase text-emerald-brand">
          <tr>
            <th className="p-3.5">Customer</th>
            <th className="p-3.5">Email</th>
            <th className="p-3.5">Phone</th>
            <th className="p-3.5">Orders</th>
            <th className="p-3.5">Total Spent</th>
            <th className="p-3.5">Status</th>
            <th className="p-3.5 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gold-brand/15">
          {customers.map((c) => (
            <tr key={c.id}>
              <td className="p-3.5 font-semibold text-emerald-brand">{c.name}</td>
              <td className="p-3.5 text-xs">{c.email}</td>
              <td className="p-3.5 text-xs">{c.phone || '-'}</td>
              <td className="p-3.5">{c.orderCount}</td>
              <td className="p-3.5 font-semibold">{formatINR(c.totalSpent)}</td>
              <td className="p-3.5">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    c.isActive ? 'bg-emerald-brand/10 text-emerald-brand' : 'bg-red-100 text-red-700'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Suspended'}
                </span>
              </td>
              <td className="p-3.5 text-right">
                <button
                  type="button"
                  onClick={() => toggleStatus(c.id, c.isActive)}
                  className="text-xs font-semibold text-emerald-brand hover:underline"
                >
                  {c.isActive ? 'Suspend' : 'Activate'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminReviewsPanel({
  reviews,
  onReload,
}: {
  reviews: Review[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();

  const handleModerate = async (id: string, isApproved: boolean) => {
    await reviewsApi.moderate(id, isApproved);
    showToast(isApproved ? 'Review approved' : 'Review hidden');
    await onReload();
  };

  const handleDelete = async (id: string) => {
    await reviewsApi.remove(id);
    showToast('Review deleted', 'info');
    await onReload();
  };

  return (
    <div className="space-y-4">
      {reviews.map((r) => (
        <div
          key={r.id}
          className="luxury-card p-5 bg-white flex flex-col sm:flex-row justify-between gap-4"
        >
          <div>
            <p className="text-xs font-semibold text-gold-muted">
              {r.product?.name} • {r.rating} ★ • by {r.user?.name}
            </p>
            {r.title && (
              <h4 className="font-serif text-lg font-bold text-emerald-brand">{r.title}</h4>
            )}
            <p className="text-sm text-charcoal-muted mt-1">{r.comment}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleModerate(r.id, !r.isApproved)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${
                r.isApproved
                  ? 'bg-emerald-brand text-gold-light'
                  : 'border border-gold-brand text-emerald-brand'
              }`}
            >
              {r.isApproved ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
              {r.isApproved ? 'Approved' : 'Hidden'}
            </button>
            <button
              type="button"
              onClick={() => handleDelete(r.id)}
              className="rounded-full border border-red-200 p-2 text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminInquiriesPanel({
  inquiries,
  onReload,
}: {
  inquiries: any[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();

  const updateStatus = async (id: string, status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED') => {
    await engagementApi.updateContactStatusAdmin(id, status);
    showToast('Inquiry status updated');
    await onReload();
  };

  return (
    <div className="space-y-4">
      <h2 className="font-serif text-2xl font-bold text-emerald-brand">
        Customer Contact Inquiries ({inquiries.length})
      </h2>
      {inquiries.length === 0 ? (
        <div className="luxury-card p-8 text-center text-sm text-charcoal-muted bg-white">
          No Contact Us submissions yet.
        </div>
      ) : (
        inquiries.map((m) => (
          <div key={m.id} className="luxury-card p-5 bg-white space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-emerald-brand">{m.subject}</h3>
                <p className="text-xs text-charcoal-muted">
                  From: <strong>{m.name}</strong> ({m.email}
                  {m.phone ? ` • ${m.phone}` : ''}) •{' '}
                  {new Date(m.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <select
                value={m.status}
                onChange={(e) => updateStatus(m.id, e.target.value as any)}
                className="input-luxury py-1.5 text-xs w-auto font-semibold"
              >
                <option value="NEW">NEW</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            </div>
            <p className="text-sm text-charcoal-brand bg-cream-warm/50 rounded-xl p-3">
              {m.message}
            </p>
          </div>
        ))
      )}
    </div>
  );
}

export function AdminNewsletterPanel({ subscribers }: { subscribers: any[] }) {
  return (
    <div className="space-y-4">
      <h2 className="font-serif text-2xl font-bold text-emerald-brand flex items-center gap-2">
        <Mail className="h-5 w-5 text-gold-muted" /> Newsletter Subscribers ({subscribers.length})
      </h2>
      <div className="luxury-card overflow-x-auto bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gold-brand/30 bg-cream-warm/70 text-xs uppercase text-emerald-brand">
            <tr>
              <th className="p-3.5">Email Address</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Subscribed On</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold-brand/15">
            {subscribers.length === 0 ? (
              <tr>
                <td colSpan={3} className="p-6 text-center text-charcoal-muted">
                  No newsletter subscribers yet.
                </td>
              </tr>
            ) : (
              subscribers.map((s) => (
                <tr key={s.id}>
                  <td className="p-3.5 font-semibold text-emerald-brand">{s.email}</td>
                  <td className="p-3.5">
                    <span className="rounded-full bg-emerald-brand/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-brand">
                      {s.isActive ? 'Active' : 'Unsubscribed'}
                    </span>
                  </td>
                  <td className="p-3.5 text-xs text-charcoal-muted">
                    {new Date(s.createdAt).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
