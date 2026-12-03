export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  createdAt?: string;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
  _count?: { products: number };
}

export interface ProductImage {
  id: string;
  url: string;
  altText?: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: string;
  weightLabel: string;
  weightGrams: number;
  sku: string;
  regularPrice: number | string;
  salePrice?: number | string | null;
  stock: number;
  isActive: boolean;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  title?: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
  user?: { id: string; name: string; email?: string };
  product?: { id: string; name: string; slug: string };
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  sku: string;
  categoryId: string;
  category: Category;
  ingredients: string;
  usageInstructions: string;
  storageInstructions: string;
  isFeatured: boolean;
  isBestseller: boolean;
  isActive: boolean;
  averageRating: number;
  reviewCount: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  images: ProductImage[];
  variants: ProductVariant[];
  reviews?: Review[];
  related?: Product[];
}

export interface CartSummary {
  subtotal: number;
  discountAmount: number;
  shippingCharge: number;
  codFee: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
}

export interface CartItem {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  product: Product;
  variant: ProductVariant;
}

export interface CartResponse {
  id: string;
  items: CartItem[];
  summary: CartSummary;
  couponApplied: string | null;
}

export interface WishlistItem {
  id: string;
  productId: string;
  product: Product;
}

export interface OrderItem {
  id: string;
  productId?: string | null;
  variantId?: string | null;
  productName: string;
  productSlug: string;
  weightLabel: string;
  sku: string;
  imageUrl?: string | null;
  unitPrice: number | string;
  quantity: number;
  totalPrice: number | string;
}

export interface Order {
  id: string;
  orderNumber: string;
  addressSnapshot: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  subtotal: number | string;
  discountAmount: number | string;
  couponCode?: string | null;
  shippingCharge: number | string;
  taxAmount: number | string;
  taxRate: number | string;
  totalAmount: number | string;
  paymentMethod: 'RAZORPAY' | 'COD';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  orderStatus: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  shippingCarrier?: string | null;
  trackingNumber?: string | null;
  notes?: string | null;
  createdAt: string;
  items: OrderItem[];
  user?: { id: string; name: string; email: string; phone?: string | null };
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string | null;
  ctaText?: string | null;
  ctaLink?: string | null;
  imageUrl: string;
  position: 'HERO' | 'PROMO' | 'CATEGORY';
  sortOrder: number;
  isActive: boolean;
}

export interface CmsContent {
  id: string;
  key: string;
  title: string;
  content: string;
  metadataJson?: any;
  updatedAt: string;
}

export interface StoreSettings {
  id: string;
  storeName: string;
  tagline: string;
  announcementText: string;
  announcementActive: boolean;
  supportEmail: string;
  supportPhone: string;
  businessAddress: string;
  gstNumber: string;
  taxRatePercent: number | string;
  shippingFlatRate: number | string;
  freeShippingThreshold: number | string;
  codEnabled: boolean;
  codFee: number | string;
  razorpayEnabled?: boolean;
  razorpayKeyId?: string | null;
  razorpayConfigured?: boolean;
  hasRazorpaySecret?: boolean;
  razorpaySecretHint?: string;
  hasWebhookSecret?: boolean;
  webhookSecretHint?: string;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
}

export interface Coupon {
  id: string;
  code: string;
  description?: string | null;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number | string;
  minOrderAmount: number | string;
  maxDiscountAmount?: number | string | null;
  usageLimit?: number | null;
  usedCount: number;
  expiresAt?: string | null;
  isActive: boolean;
}
