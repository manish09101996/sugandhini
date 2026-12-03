'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authApi,
  cartApi,
  cmsApi,
  getStoredTokens,
  setStoredTokens,
  wishlistApi,
} from '@/lib/api';
import { getEffectivePrice } from '@/lib/format';
import type {
  CartItem,
  CartResponse,
  CartSummary,
  Product,
  ProductVariant,
  StoreSettings,
  User,
  WishlistItem,
} from '@/types';

const GUEST_CART_KEY = 'sugandhini_guest_cart';
const GUEST_WISHLIST_KEY = 'sugandhini_guest_wishlist';

interface GuestCartEntry {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  cart: CartResponse;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  wishlist: WishlistItem[];
  settings: StoreSettings | null;
  couponCode: string;
  setCouponCode: (code: string) => void;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; phone?: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => Promise<void>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  refreshCart: (overrideCoupon?: string, paymentMethod?: 'RAZORPAY' | 'COD') => Promise<void>;
  toggleWishlist: (product: Product) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const defaultSettings: StoreSettings = {
  id: 'default',
  storeName: 'Sugandhini Spices',
  tagline: 'Pure Flavours, Naturally Yours.',
  announcementText:
    'Complimentary Pan-India Shipping on orders above ₹799 • Use code PURE10 for 10% off',
  announcementActive: true,
  supportEmail: 'care@sugandhinispices.com',
  supportPhone: '+91 98765 43210',
  businessAddress: '42 Spice Heritage Lane, Unjha, Gujarat 384170, India',
  gstNumber: '24AABCS1429B1Z5',
  taxRatePercent: 5,
  shippingFlatRate: 69,
  freeShippingThreshold: 799,
  codEnabled: true,
  codFee: 30,
  instagramUrl: 'https://instagram.com/sugandhinispices',
  facebookUrl: 'https://facebook.com/sugandhinispices',
};

const emptySummary: CartSummary = {
  subtotal: 0,
  discountAmount: 0,
  shippingCharge: 0,
  codFee: 0,
  taxRate: 5,
  taxAmount: 0,
  totalAmount: 0,
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function computeGuestCart(entries: GuestCartEntry[], settings: StoreSettings): CartResponse {
  const items: CartItem[] = entries.map((e) => ({
    id: `${e.product.id}__${e.variant.id}`,
    productId: e.product.id,
    variantId: e.variant.id,
    quantity: e.quantity,
    product: e.product,
    variant: e.variant,
  }));

  const subtotal = Number(
    items.reduce((sum, i) => sum + getEffectivePrice(i.variant) * i.quantity, 0).toFixed(2),
  );
  const freeThreshold = Number(settings.freeShippingThreshold || 799);
  const shippingCharge =
    subtotal === 0 || subtotal >= freeThreshold ? 0 : Number(settings.shippingFlatRate || 69);
  const taxRate = Number(settings.taxRatePercent || 5);
  const taxAmount = Number(((subtotal * taxRate) / 100).toFixed(2));
  const totalAmount = Number((subtotal + shippingCharge + taxAmount).toFixed(2));

  return {
    id: 'guest',
    items,
    summary: {
      subtotal,
      discountAmount: 0,
      shippingCharge,
      codFee: 0,
      taxRate,
      taxAmount,
      totalAmount,
    },
    couponApplied: null,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [settings, setSettings] = useState<StoreSettings | null>(defaultSettings);
  const [cart, setCart] = useState<CartResponse>({
    id: 'guest',
    items: [],
    summary: emptySummary,
    couponApplied: null,
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const loadGuestData = useCallback((activeSettings: StoreSettings) => {
    try {
      const rawCart = localStorage.getItem(GUEST_CART_KEY);
      const entries: GuestCartEntry[] = rawCart ? JSON.parse(rawCart) : [];
      setCart(computeGuestCart(entries, activeSettings));
    } catch {
      setCart({ id: 'guest', items: [], summary: emptySummary, couponApplied: null });
    }

    try {
      const rawWishlist = localStorage.getItem(GUEST_WISHLIST_KEY);
      const savedProducts: Product[] = rawWishlist ? JSON.parse(rawWishlist) : [];
      setWishlist(
        savedProducts.map((p) => ({
          id: `guest-${p.id}`,
          productId: p.id,
          product: p,
        })),
      );
    } catch {
      setWishlist([]);
    }
  }, []);

  const refreshCart = useCallback(
    async (overrideCoupon?: string, paymentMethod: 'RAZORPAY' | 'COD' = 'RAZORPAY') => {
      const activeSettings = settings || defaultSettings;
      const tokens = getStoredTokens();
      if (!tokens?.accessToken) {
        loadGuestData(activeSettings);
        return;
      }
      try {
        const nextCart = await cartApi.get(overrideCoupon ?? couponCode, paymentMethod);
        setCart(nextCart);
      } catch {
        // ignore transient error
      }
    },
    [couponCode, loadGuestData, settings],
  );

  const bootstrap = useCallback(async () => {
    let loadedSettings = defaultSettings;
    try {
      loadedSettings = await cmsApi.getSettings();
      setSettings(loadedSettings);
    } catch {
      setSettings(defaultSettings);
    }

    const tokens = getStoredTokens();
    if (tokens?.accessToken) {
      try {
        const me = await authApi.me();
        setUser(me);
        const [serverCart, serverWishlist] = await Promise.all([
          cartApi.get(),
          wishlistApi.list(),
        ]);
        setCart(serverCart);
        setWishlist(serverWishlist);
      } catch {
        setStoredTokens(null);
        setUser(null);
        loadGuestData(loadedSettings);
      }
    } else {
      loadGuestData(loadedSettings);
    }
    setAuthLoading(false);
  }, [loadGuestData]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const mergeGuestStateAfterAuth = useCallback(async () => {
    try {
      const rawCart = localStorage.getItem(GUEST_CART_KEY);
      if (rawCart) {
        const entries: GuestCartEntry[] = JSON.parse(rawCart);
        if (entries.length > 0) {
          await cartApi.merge(
            entries.map((e) => ({
              productId: e.product.id,
              variantId: e.variant.id,
              quantity: e.quantity,
            })),
          );
          localStorage.removeItem(GUEST_CART_KEY);
        }
      }
    } catch {
      // ignore
    }

    try {
      const rawWish = localStorage.getItem(GUEST_WISHLIST_KEY);
      if (rawWish) {
        const products: Product[] = JSON.parse(rawWish);
        for (const p of products) {
          await wishlistApi.toggle(p.id).catch(() => {});
        }
        localStorage.removeItem(GUEST_WISHLIST_KEY);
      }
    } catch {
      // ignore
    }

    const [serverCart, serverWishlist] = await Promise.all([cartApi.get(), wishlistApi.list()]);
    setCart(serverCart);
    setWishlist(serverWishlist);
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setStoredTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
    setUser(res.user);
    await mergeGuestStateAfterAuth();
    showToast(`Welcome back, ${res.user.name}`);
    return res.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
  }) => {
    const res = await authApi.register(payload);
    setStoredTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
    setUser(res.user);
    await mergeGuestStateAfterAuth();
    showToast(`Welcome to Sugandhini Spices, ${res.user.name}`);
    return res.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore
    }
    setStoredTokens(null);
    setUser(null);
    setCouponCode('');
    loadGuestData(settings || defaultSettings);
    showToast('Signed out successfully', 'info');
  };

  const refreshUser = async () => {
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      setUser(null);
    }
  };

  const addToCart = async (product: Product, variant: ProductVariant, quantity = 1) => {
    if (variant.stock < quantity) {
      showToast('Requested quantity exceeds available stock', 'error');
      return;
    }

    if (user) {
      try {
        const updated = await cartApi.addItem({
          productId: product.id,
          variantId: variant.id,
          quantity,
        });
        setCart(updated);
        setCartOpen(true);
        showToast(`${product.name} (${variant.weightLabel}) added to cart`);
      } catch (err: any) {
        showToast(err.message || 'Could not add item to cart', 'error');
      }
      return;
    }

    const raw = localStorage.getItem(GUEST_CART_KEY);
    const entries: GuestCartEntry[] = raw ? JSON.parse(raw) : [];
    const existing = entries.find((e) => e.variant.id === variant.id);
    if (existing) {
      existing.quantity = Math.min(variant.stock, existing.quantity + quantity);
    } else {
      entries.push({ product, variant, quantity });
    }
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
    setCart(computeGuestCart(entries, settings || defaultSettings));
    setCartOpen(true);
    showToast(`${product.name} (${variant.weightLabel}) added to cart`);
  };

  const updateCartQuantity = async (itemId: string, quantity: number) => {
    if (user) {
      try {
        const updated = await cartApi.updateItem(itemId, quantity);
        setCart(updated);
      } catch (err: any) {
        showToast(err.message || 'Unable to update quantity', 'error');
      }
      return;
    }

    const raw = localStorage.getItem(GUEST_CART_KEY);
    let entries: GuestCartEntry[] = raw ? JSON.parse(raw) : [];
    if (quantity <= 0) {
      entries = entries.filter((e) => `${e.product.id}__${e.variant.id}` !== itemId);
    } else {
      entries = entries.map((e) =>
        `${e.product.id}__${e.variant.id}` === itemId
          ? { ...e, quantity: Math.min(e.variant.stock, quantity) }
          : e,
      );
    }
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
    setCart(computeGuestCart(entries, settings || defaultSettings));
  };

  const removeCartItem = async (itemId: string) => {
    if (user) {
      try {
        const updated = await cartApi.removeItem(itemId);
        setCart(updated);
        showToast('Item removed from cart', 'info');
      } catch (err: any) {
        showToast(err.message || 'Failed to remove item', 'error');
      }
      return;
    }

    const raw = localStorage.getItem(GUEST_CART_KEY);
    const entries: GuestCartEntry[] = raw ? JSON.parse(raw) : [];
    const next = entries.filter((e) => `${e.product.id}__${e.variant.id}` !== itemId);
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
    setCart(computeGuestCart(next, settings || defaultSettings));
    showToast('Item removed from cart', 'info');
  };

  const toggleWishlist = async (product: Product) => {
    if (user) {
      try {
        const res = await wishlistApi.toggle(product.id);
        setWishlist(res.items);
        showToast(res.saved ? 'Saved to your wishlist' : 'Removed from wishlist', 'info');
      } catch (err: any) {
        showToast(err.message || 'Could not update wishlist', 'error');
      }
      return;
    }

    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    const saved: Product[] = raw ? JSON.parse(raw) : [];
    const exists = saved.some((p) => p.id === product.id);
    const next = exists ? saved.filter((p) => p.id !== product.id) : [...saved, product];
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
    setWishlist(next.map((p) => ({ id: `guest-${p.id}`, productId: p.id, product: p })));
    showToast(exists ? 'Removed from wishlist' : 'Saved to your wishlist', 'info');
  };

  const isInWishlist = useCallback(
    (productId: string) => wishlist.some((w) => w.productId === productId),
    [wishlist],
  );

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        cart,
        cartOpen,
        setCartOpen,
        wishlist,
        settings,
        couponCode,
        setCouponCode,
        login,
        register,
        logout,
        refreshUser,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        refreshCart,
        toggleWishlist,
        isInWishlist,
        showToast,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-luxury backdrop-blur-md transition-all ${
              t.type === 'error'
                ? 'border-red-300 bg-red-950/95 text-red-50'
                : t.type === 'info'
                  ? 'border-gold-brand/50 bg-emerald-deep/95 text-cream-brand'
                  : 'border-gold-brand bg-emerald-brand/95 text-cream-brand'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
