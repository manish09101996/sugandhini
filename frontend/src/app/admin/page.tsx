'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Boxes,
  ExternalLink,
  FolderTree,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Package,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  AdminCategoriesPanel,
  AdminInventoryPanel,
  AdminProductsPanel,
} from '@/components/admin/AdminCatalogPanels';
import {
  AdminBannersCmsPanel,
  AdminSettingsPanel,
} from '@/components/admin/AdminCmsSettingsPanels';
import {
  AdminCouponsPanel,
  AdminCustomersPanel,
  AdminInquiriesPanel,
  AdminNewsletterPanel,
  AdminOrdersPanel,
  AdminReviewsPanel,
} from '@/components/admin/AdminCommercePanels';
import { useStore } from '@/context/StoreContext';
import {
  adminApi,
  categoriesApi,
  cmsApi,
  couponsApi,
  engagementApi,
  ordersApi,
  productsApi,
  reviewsApi,
} from '@/lib/api';
import { formatINR } from '@/lib/format';
import type {
  Banner,
  Category,
  CmsContent,
  Coupon,
  Order,
  Product,
  Review,
  StoreSettings,
} from '@/types';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'reviews'
  | 'cms'
  | 'inquiries'
  | 'newsletter'
  | 'settings';

export default function AdminDashboardPage() {
  const { user, authLoading, logout } = useStore();
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState<{
    kpis: { totalSales: number; totalOrders: number; totalCustomers: number; totalProducts: number };
    revenueSeries: { label: string; revenue: number; orders: number }[];
    recentOrders: Order[];
    lowStockVariants: any[];
  } | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [contents, setContents] = useState<CmsContent[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [an, prods, cats, ords, coups, custs, revs, bans, cms, inqs, subs, sets] =
        await Promise.all([
          adminApi.analytics(),
          productsApi.list({ includeInactive: 'true', limit: 100 }),
          categoriesApi.list(true),
          ordersApi.listAdmin({ limit: 100 }),
          couponsApi.listAdmin(),
          adminApi.customers(),
          reviewsApi.listAdmin(),
          cmsApi.getBanners(true),
          cmsApi.getAllContent(),
          engagementApi.listContactsAdmin(),
          engagementApi.listSubscribersAdmin(),
          cmsApi.getAdminSettings(),
        ]);
      setAnalytics(an);
      setProducts(prods.items);
      setCategories(cats);
      setOrders(ords.items);
      setCoupons(coups);
      setCustomers(custs);
      setReviews(revs);
      setBanners(bans);
      setContents(cms);
      setInquiries(inqs);
      setSubscribers(subs);
      setStoreSettings(sets);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === 'ADMIN') {
      loadAll();
    }
  }, [authLoading, user, loadAll]);

  if (authLoading) {
    return <div className="py-20 text-center font-serif text-xl">Loading Admin Console...</div>;
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="luxury-card p-10 space-y-4">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-700" />
          <h1 className="font-serif text-3xl font-bold text-emerald-brand">
            Administrator Access Required
          </h1>
          <p className="text-sm text-charcoal-muted">
            Sign in with an administrator account to manage Sugandhini Spices products, orders, and
            store configuration.
          </p>
          <Link href="/login?redirect=/admin" className="btn-gold">
            Sign In as Admin
          </Link>
        </div>
      </div>
    );
  }

  const menuGroups: {
    heading: string;
    items: { id: AdminTab; label: string; icon: any; badge?: number }[];
  }[] = [
    {
      heading: 'Analytics',
      items: [{ id: 'overview', label: 'Overview & Sales', icon: LayoutDashboard }],
    },
    {
      heading: 'Catalog & Stock',
      items: [
        { id: 'products', label: 'Products', icon: Package, badge: products.length },
        { id: 'categories', label: 'Categories', icon: FolderTree, badge: categories.length },
        {
          id: 'inventory',
          label: 'Inventory & Pricing',
          icon: Boxes,
          badge: analytics?.lowStockVariants.length || undefined,
        },
      ],
    },
    {
      heading: 'Orders & Customers',
      items: [
        { id: 'orders', label: 'Orders & Invoices', icon: ShoppingBag, badge: orders.length },
        { id: 'customers', label: 'Customers', icon: Users, badge: customers.length },
        { id: 'coupons', label: 'Coupons', icon: Tag, badge: coupons.length },
        { id: 'reviews', label: 'Reviews', icon: MessageSquare, badge: reviews.length },
      ],
    },
    {
      heading: 'CMS & Engagement',
      items: [
        { id: 'cms', label: 'Banners & CMS', icon: BarChart3 },
        {
          id: 'inquiries',
          label: 'Contact Inquiries',
          icon: Inbox,
          badge: inquiries.filter((i) => i.status === 'NEW').length || undefined,
        },
        { id: 'newsletter', label: 'Newsletter', icon: Mail, badge: subscribers.length },
      ],
    },
    {
      heading: 'Store Setup',
      items: [{ id: 'settings', label: 'Shipping, Tax & Store', icon: Settings }],
    },
  ];

  const activeLabel =
    menuGroups.flatMap((g) => g.items).find((i) => i.id === tab)?.label || 'Overview';

  const maxRevenue = Math.max(1, ...(analytics?.revenueSeries.map((r) => r.revenue) || [1]));

  const sidebarContent = (
    <div className="flex h-full flex-col bg-emerald-brand text-cream-brand">
      {/* Brand Crest Header inside Sidebar */}
      <div className="border-b border-gold-brand/30 px-4 py-4 flex items-center justify-between gap-2">
        <Link href="/admin" className="flex items-center gap-3 min-w-0">
          <img
            src="/images/brand/logo.jpg"
            alt="Sugandhini Spices"
            className="h-11 w-11 shrink-0 rounded-full border border-gold-brand/70 object-contain"
          />
          <div className="min-w-0">
            <span className="block font-serif text-lg font-bold text-cream-brand truncate">
              Sugandhini Spices
            </span>
            <span className="block text-[10px] uppercase tracking-[0.16em] text-gold-light font-semibold">
              Admin Console
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-cream-brand hover:bg-white/10"
          aria-label="Close Admin Menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {menuGroups.map((group) => (
          <div key={group.heading}>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-light/75">
              {group.heading}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? 'bg-gold-gradient text-emerald-deep font-bold shadow-gold'
                        : 'text-cream-brand/85 hover:bg-emerald-deep/70 hover:text-gold-light'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`h-4 w-4 ${active ? 'text-emerald-deep' : 'text-gold-light'}`} />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active
                            ? 'bg-emerald-deep text-gold-light'
                            : 'bg-emerald-deep/80 text-gold-light border border-gold-brand/30'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="border-t border-gold-brand/30 p-4 space-y-2 bg-emerald-deep/60">
        <Link
          href="/"
          className="flex w-full items-center justify-between rounded-xl border border-gold-brand/35 px-3.5 py-2 text-xs font-semibold text-cream-brand hover:bg-emerald-brand transition"
        >
          <span>View Live Storefront</span>
          <ExternalLink className="h-3.5 w-3.5 text-gold-light" />
        </Link>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.push('/login');
          }}
          className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-950/50 transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out ({user.name})
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream-brand flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 border-r-2 border-gold-brand/40 shadow-xl">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-emerald-deep/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0">
        {/* Top Utility Header */}
        <div className="border-b border-gold-brand/30 bg-cream-card/90 px-4 py-4 sm:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-gold-brand/40 bg-white p-2 text-emerald-brand"
              aria-label="Open Admin Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold-muted">
                Sugandhini Spices Control Centre
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-emerald-brand">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadAll}
              className="btn-outline py-2 px-4 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Data
            </button>
          </div>
        </div>

        {/* Workspace Content */}
        <div className="p-4 sm:p-8 max-w-7xl mx-auto">
          {loading ? (
            <div className="luxury-card p-12 text-center font-serif text-xl text-emerald-brand bg-white">
              Loading store metrics...
            </div>
          ) : (
            <>
              {tab === 'overview' && analytics && (
                <div className="space-y-8">
                  {/* KPI Cards */}
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      {
                        label: 'Total Sales',
                        value: formatINR(analytics.kpis.totalSales),
                        sub: 'Non-cancelled revenue',
                        icon: TrendingUp,
                        action: () => setTab('orders'),
                      },
                      {
                        label: 'Total Orders',
                        value: String(analytics.kpis.totalOrders),
                        sub: 'View & fulfill orders',
                        icon: ShoppingBag,
                        action: () => setTab('orders'),
                      },
                      {
                        label: 'Customers',
                        value: String(analytics.kpis.totalCustomers),
                        sub: 'Registered shoppers',
                        icon: Users,
                        action: () => setTab('customers'),
                      },
                      {
                        label: 'Spice Catalog',
                        value: String(analytics.kpis.totalProducts),
                        sub: `${categories.length} active categories`,
                        icon: Package,
                        action: () => setTab('products'),
                      },
                    ].map((kpi) => {
                      const Icon = kpi.icon;
                      return (
                        <button
                          key={kpi.label}
                          type="button"
                          onClick={kpi.action}
                          className="luxury-card p-6 bg-white text-left hover:border-gold-brand transition group"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-bold uppercase tracking-wider text-gold-muted">
                              {kpi.label}
                            </p>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-brand/10 text-emerald-brand group-hover:bg-emerald-brand group-hover:text-gold-light transition">
                              <Icon className="h-4 w-4" />
                            </div>
                          </div>
                          <p className="mt-2 font-serif text-3xl font-bold text-emerald-brand">
                            {kpi.value}
                          </p>
                          <p className="mt-1 text-xs text-charcoal-muted">{kpi.sub}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Actions */}
                  <div className="luxury-card p-5 bg-emerald-gradient text-cream-brand flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-serif text-xl font-bold text-gold-light">
                        Quick Store Shortcuts
                      </h2>
                      <p className="text-xs text-cream-brand/80">
                        Jump straight to daily e-commerce operations.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setTab('products')}
                        className="btn-gold py-2 px-4 text-xs"
                      >
                        Manage Products
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('orders')}
                        className="rounded-full border border-gold-brand/50 px-4 py-2 text-xs font-semibold text-cream-brand hover:bg-white/10"
                      >
                        Process Orders
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('cms')}
                        className="rounded-full border border-gold-brand/50 px-4 py-2 text-xs font-semibold text-cream-brand hover:bg-white/10"
                      >
                        Edit Banners &amp; CMS
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('settings')}
                        className="rounded-full border border-gold-brand/50 px-4 py-2 text-xs font-semibold text-cream-brand hover:bg-white/10"
                      >
                        Shipping &amp; GST
                      </button>
                    </div>
                  </div>

                  {/* Revenue Analytics & Low Stock */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-8 luxury-card p-6 bg-white">
                      <h2 className="font-serif text-2xl font-bold text-emerald-brand mb-6">
                        6-Month Revenue Analytics
                      </h2>
                      <div className="grid grid-cols-6 gap-3 items-end h-52 pt-4">
                        {analytics.revenueSeries.map((pt) => {
                          const heightPct = Math.max(8, Math.round((pt.revenue / maxRevenue) * 100));
                          return (
                            <div key={pt.label} className="flex flex-col items-center h-full justify-end">
                              <span className="text-[11px] font-bold text-emerald-brand mb-1">
                                {formatINR(pt.revenue)}
                              </span>
                              <div
                                className="w-full max-w-[44px] rounded-t-xl bg-emerald-gradient border border-gold-brand/40 transition-all"
                                style={{ height: `${heightPct}%` }}
                              />
                              <span className="mt-2 text-xs font-semibold text-charcoal-muted">
                                {pt.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-4 luxury-card p-6 bg-white">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="font-serif text-2xl font-bold text-emerald-brand flex items-center gap-2">
                          <Boxes className="h-5 w-5 text-gold-muted" /> Low Stock
                        </h2>
                        <button
                          type="button"
                          onClick={() => setTab('inventory')}
                          className="text-xs font-semibold text-emerald-brand hover:underline"
                        >
                          Manage
                        </button>
                      </div>
                      {analytics.lowStockVariants.length === 0 ? (
                        <p className="text-sm text-charcoal-muted">
                          All spice variants are well-stocked (above 15 packs).
                        </p>
                      ) : (
                        <ul className="space-y-2.5 text-sm">
                          {analytics.lowStockVariants.map((v) => (
                            <li
                              key={v.id}
                              className="flex items-center justify-between border-b border-gold-brand/15 pb-2"
                            >
                              <span className="font-medium text-emerald-brand">
                                {v.product?.name} ({v.weightLabel})
                              </span>
                              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                                {v.stock} left
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Recent Orders */}
                  <div className="luxury-card p-6 bg-white">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-serif text-2xl font-bold text-emerald-brand">
                        Recent Orders
                      </h2>
                      <button
                        type="button"
                        onClick={() => setTab('orders')}
                        className="text-xs font-semibold text-emerald-brand hover:underline"
                      >
                        Manage All Orders →
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-gold-brand/30 text-xs uppercase text-emerald-brand">
                          <tr>
                            <th className="py-2.5">Order #</th>
                            <th className="py-2.5">Customer</th>
                            <th className="py-2.5">Total</th>
                            <th className="py-2.5">Payment</th>
                            <th className="py-2.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gold-brand/15">
                          {analytics.recentOrders.map((o) => (
                            <tr key={o.id}>
                              <td className="py-2.5 font-bold text-emerald-brand">#{o.orderNumber}</td>
                              <td className="py-2.5">{o.user?.name}</td>
                              <td className="py-2.5 font-semibold">{formatINR(o.totalAmount)}</td>
                              <td className="py-2.5 text-xs">
                                {o.paymentMethod} ({o.paymentStatus})
                              </td>
                              <td className="py-2.5 text-xs font-bold">{o.orderStatus}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'products' && (
                <AdminProductsPanel products={products} categories={categories} onReload={loadAll} />
              )}
              {tab === 'categories' && (
                <AdminCategoriesPanel categories={categories} onReload={loadAll} />
              )}
              {tab === 'inventory' && (
                <AdminInventoryPanel products={products} onReload={loadAll} />
              )}
              {tab === 'orders' && <AdminOrdersPanel orders={orders} onReload={loadAll} />}
              {tab === 'customers' && (
                <AdminCustomersPanel customers={customers} onReload={loadAll} />
              )}
              {tab === 'coupons' && <AdminCouponsPanel coupons={coupons} onReload={loadAll} />}
              {tab === 'reviews' && <AdminReviewsPanel reviews={reviews} onReload={loadAll} />}
              {tab === 'cms' && (
                <AdminBannersCmsPanel banners={banners} contents={contents} onReload={loadAll} />
              )}
              {tab === 'inquiries' && (
                <AdminInquiriesPanel inquiries={inquiries} onReload={loadAll} />
              )}
              {tab === 'newsletter' && <AdminNewsletterPanel subscribers={subscribers} />}
              {tab === 'settings' && storeSettings && (
                <AdminSettingsPanel settings={storeSettings} onReload={loadAll} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
