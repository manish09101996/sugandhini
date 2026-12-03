import type {
  Address,
  Banner,
  CartResponse,
  Category,
  CmsContent,
  Coupon,
  Order,
  Product,
  Review,
  StoreSettings,
  User,
  WishlistItem,
} from '@/types';

function getClientApiUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' && window.location.port === '3000') {
      return 'http://localhost:4000/api/v1';
    }
    return '/api/v1';
  }
  return process.env.INTERNAL_API_URL || 'http://127.0.0.1:4000/api/v1';
}

function getServerApiUrl(): string {
  return (
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:4000/api/v1'
  );
}

const TOKEN_STORAGE_KEY = 'sugandhini_tokens';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export function getStoredTokens(): StoredTokens | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredTokens) : null;
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens: StoredTokens | null) {
  if (typeof window === 'undefined') return;
  if (!tokens) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } else {
    localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
  }
}

let refreshPromise: Promise<StoredTokens | null> | null = null;

async function tryRefreshTokens(): Promise<StoredTokens | null> {
  const current = getStoredTokens();
  if (!current?.refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${getClientApiUrl()}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: current.refreshToken }),
        });
        if (!res.ok) {
          setStoredTokens(null);
          return null;
        }
        const data = await res.json();
        const nextTokens: StoredTokens = {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        };
        setStoredTokens(nextTokens);
        return nextTokens;
      } catch {
        setStoredTokens(null);
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; retry?: boolean } = {},
): Promise<T> {
  const { skipAuth, retry = true, headers, ...rest } = options;
  const tokens = !skipAuth ? getStoredTokens() : null;

  const isFormData = typeof FormData !== 'undefined' && rest.body instanceof FormData;

  const res = await fetch(`${getClientApiUrl()}${path}`, {
    ...rest,
    headers: {
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(tokens?.accessToken ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
      ...(headers || {}),
    },
  });

  if (res.status === 401 && !skipAuth && retry && tokens?.refreshToken) {
    const refreshed = await tryRefreshTokens();
    if (refreshed) {
      return apiRequest<T>(path, { ...options, retry: false });
    }
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (Array.isArray(errBody?.message)) {
        message = errBody.message.join(', ');
      } else if (errBody?.message) {
        message = errBody.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/**
 * Server-side fetch helper for Next.js App Router pages & SEO metadata.
 * Returns null gracefully if backend is unavailable during static build.
 */
export async function serverFetch<T>(path: string, revalidate = 60): Promise<T | null> {
  const inMemoryDispatch = (globalThis as any).__SUGANDHINI_DISPATCH;
  if (typeof inMemoryDispatch === 'function') {
    try {
      return (await inMemoryDispatch(path)) as T | null;
    } catch {
      return null;
    }
  }
  try {
    const res = await fetch(`${getServerApiUrl()}${path}`, {
      ...(revalidate === 0 ? { cache: 'no-store' as const } : { next: { revalidate } }),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const authApi = {
  register: (body: { name: string; email: string; phone?: string; password: string }) =>
    apiRequest<{ user: User; accessToken: string; refreshToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
      skipAuth: true,
    }),
  login: (body: { email: string; password: string }) =>
    apiRequest<{ user: User; accessToken: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
      skipAuth: true,
    }),
  logout: () => apiRequest<{ message: string }>('/auth/logout', { method: 'POST' }),
  me: () => apiRequest<User>('/auth/me'),
};

export const usersApi = {
  getProfile: () => apiRequest<User & { addresses: Address[] }>('/users/profile'),
  updateProfile: (body: { name?: string; phone?: string }) =>
    apiRequest<User>('/users/profile', { method: 'PATCH', body: JSON.stringify(body) }),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    apiRequest<{ message: string }>('/users/password', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getAddresses: () => apiRequest<Address[]>('/users/addresses'),
  createAddress: (body: Omit<Address, 'id'>) =>
    apiRequest<Address>('/users/addresses', { method: 'POST', body: JSON.stringify(body) }),
  updateAddress: (id: string, body: Partial<Omit<Address, 'id'>>) =>
    apiRequest<Address>(`/users/addresses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteAddress: (id: string) =>
    apiRequest<{ message: string }>(`/users/addresses/${id}`, { method: 'DELETE' }),
};

export const categoriesApi = {
  list: (includeInactive = false) =>
    apiRequest<Category[]>(`/categories?includeInactive=${includeInactive}`, { skipAuth: true }),
  bySlug: (slug: string) => apiRequest<Category>(`/categories/${slug}`, { skipAuth: true }),
  create: (body: any) => apiRequest<Category>('/categories', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: any) =>
    apiRequest<Category>(`/categories/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: string) => apiRequest<{ message: string }>(`/categories/${id}`, { method: 'DELETE' }),
};

export const productsApi = {
  list: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiRequest<{
      items: Product[];
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>(`/products?${qs.toString()}`, { skipAuth: true });
  },
  bySlug: (slug: string) => apiRequest<Product>(`/products/${slug}`, { skipAuth: true }),
  create: (body: any) => apiRequest<Product>('/products', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: any) =>
    apiRequest<Product>(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: string) => apiRequest<{ message: string }>(`/products/${id}`, { method: 'DELETE' }),
};

export const cartApi = {
  get: (couponCode?: string, paymentMethod: 'RAZORPAY' | 'COD' = 'RAZORPAY') => {
    const qs = new URLSearchParams();
    if (couponCode) qs.set('couponCode', couponCode);
    qs.set('paymentMethod', paymentMethod);
    return apiRequest<CartResponse>(`/cart?${qs.toString()}`);
  },
  addItem: (body: { productId: string; variantId: string; quantity: number }) =>
    apiRequest<CartResponse>('/cart/items', { method: 'POST', body: JSON.stringify(body) }),
  updateItem: (itemId: string, quantity: number) =>
    apiRequest<CartResponse>(`/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),
  removeItem: (itemId: string) =>
    apiRequest<CartResponse>(`/cart/items/${itemId}`, { method: 'DELETE' }),
  merge: (items: { productId: string; variantId: string; quantity: number }[]) =>
    apiRequest<CartResponse>('/cart/merge', { method: 'POST', body: JSON.stringify({ items }) }),
};

export const wishlistApi = {
  list: () => apiRequest<WishlistItem[]>('/wishlist'),
  toggle: (productId: string) =>
    apiRequest<{ saved: boolean; items: WishlistItem[] }>(`/wishlist/${productId}`, {
      method: 'POST',
    }),
  remove: (productId: string) =>
    apiRequest<{ items: WishlistItem[] }>(`/wishlist/${productId}`, { method: 'DELETE' }),
};

export const couponsApi = {
  validate: (code: string, subtotal: number) =>
    apiRequest<{ valid: boolean; code: string; discountAmount: number; description?: string }>(
      '/coupons/validate',
      { method: 'POST', body: JSON.stringify({ code, subtotal }), skipAuth: true },
    ),
  listAdmin: () => apiRequest<Coupon[]>('/coupons'),
  create: (body: any) => apiRequest<Coupon>('/coupons', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: any) =>
    apiRequest<Coupon>(`/coupons/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: string) => apiRequest<{ message: string }>(`/coupons/${id}`, { method: 'DELETE' }),
};

export const ordersApi = {
  create: (body: {
    addressId?: string;
    shippingAddress?: any;
    saveAddress?: boolean;
    paymentMethod: 'RAZORPAY' | 'COD';
    couponCode?: string;
    notes?: string;
  }) => apiRequest<Order>('/orders', { method: 'POST', body: JSON.stringify(body) }),
  myOrders: () => apiRequest<Order[]>('/orders/my'),
  getById: (id: string) => apiRequest<Order>(`/orders/${id}`),
  getInvoice: (id: string) =>
    apiRequest<{
      invoiceNumber: string;
      issuedAt: string;
      seller: { name: string; address: string; gstNumber: string; email: string; phone: string };
      order: Order;
    }>(`/orders/${id}/invoice`),
  listAdmin: (params: { status?: string; search?: string; page?: number; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiRequest<{ items: Order[]; meta: any }>(`/orders/admin/all?${qs.toString()}`);
  },
  updateStatusAdmin: (
    id: string,
    body: {
      orderStatus?: Order['orderStatus'];
      paymentStatus?: Order['paymentStatus'];
      shippingCarrier?: string;
      trackingNumber?: string;
    },
  ) => apiRequest<Order>(`/orders/admin/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),
};

export const paymentsApi = {
  createRazorpayOrder: (orderId: string) =>
    apiRequest<{
      keyId: string;
      razorpayOrderId: string;
      amount: number;
      currency: string;
      orderNumber: string;
    }>('/payments/razorpay/create-order', {
      method: 'POST',
      body: JSON.stringify({ orderId }),
    }),
  verifyRazorpay: (body: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) =>
    apiRequest<{ verified: boolean; order: Order }>('/payments/razorpay/verify', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};

export const reviewsApi = {
  highlights: () => apiRequest<Review[]>('/reviews/highlights', { skipAuth: true }),
  create: (body: { productId: string; rating: number; title?: string; comment: string }) =>
    apiRequest<Review>('/reviews', { method: 'POST', body: JSON.stringify(body) }),
  listAdmin: () => apiRequest<Review[]>('/reviews/admin'),
  moderate: (id: string, isApproved: boolean) =>
    apiRequest<Review>(`/reviews/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ isApproved }),
    }),
  remove: (id: string) => apiRequest<{ message: string }>(`/reviews/${id}`, { method: 'DELETE' }),
};

export const cmsApi = {
  getBanners: (includeInactive = false) =>
    apiRequest<Banner[]>(`/cms/banners?includeInactive=${includeInactive}`, { skipAuth: true }),
  createBanner: (body: any) =>
    apiRequest<Banner>('/cms/banners', { method: 'POST', body: JSON.stringify(body) }),
  updateBanner: (id: string, body: any) =>
    apiRequest<Banner>(`/cms/banners/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteBanner: (id: string) =>
    apiRequest<{ message: string }>(`/cms/banners/${id}`, { method: 'DELETE' }),
  getAllContent: () => apiRequest<CmsContent[]>('/cms/content', { skipAuth: true }),
  getContentByKey: (key: string) => apiRequest<CmsContent>(`/cms/content/${key}`, { skipAuth: true }),
  upsertContent: (key: string, body: { title: string; content: string; metadataJson?: any }) =>
    apiRequest<CmsContent>(`/cms/content/${key}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getSettings: () => apiRequest<StoreSettings>('/cms/settings', { skipAuth: true }),
  getAdminSettings: () => apiRequest<StoreSettings>('/cms/settings/admin'),
  updateSettings: (body: Partial<StoreSettings> & { razorpayKeySecret?: string; razorpayWebhookSecret?: string }) =>
    apiRequest<StoreSettings>('/cms/settings', { method: 'PATCH', body: JSON.stringify(body) }),
};

export const adminApi = {
  analytics: () =>
    apiRequest<{
      kpis: { totalSales: number; totalOrders: number; totalCustomers: number; totalProducts: number };
      revenueSeries: { label: string; revenue: number; orders: number }[];
      recentOrders: Order[];
      lowStockVariants: any[];
    }>('/admin/analytics'),
  customers: () =>
    apiRequest<
      {
        id: string;
        name: string;
        email: string;
        phone?: string | null;
        isActive: boolean;
        createdAt: string;
        orderCount: number;
        totalSpent: number;
      }[]
    >('/admin/customers'),
  toggleCustomer: (id: string, isActive: boolean) =>
    apiRequest(`/admin/customers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
};

export const uploadApi = {
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<{ url: string; publicId: string; provider: string }>('/upload/image', {
      method: 'POST',
      body: formData,
    });
  },
};

export const engagementApi = {
  submitContact: (body: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }) =>
    apiRequest<{ message: string; id: string }>('/contact', {
      method: 'POST',
      body: JSON.stringify(body),
      skipAuth: true,
    }),
  subscribeNewsletter: (email: string) =>
    apiRequest<{ message: string }>('/newsletter/subscribe', {
      method: 'POST',
      body: JSON.stringify({ email }),
      skipAuth: true,
    }),
  listContactsAdmin: () => apiRequest<any[]>('/contact/admin'),
  updateContactStatusAdmin: (id: string, status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED') =>
    apiRequest<any>(`/contact/admin/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  listSubscribersAdmin: () => apiRequest<any[]>('/newsletter/admin'),
};
