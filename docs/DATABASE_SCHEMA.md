# Sugandhini Spices — PostgreSQL Database Schema

Defined in `backend/prisma/schema.prisma` using Prisma ORM.

## Core Models

- **`User`**: Stores customers and admins (`CUSTOMER`, `ADMIN`), bcryptjs `passwordHash`, `isActive`, and revocable `refreshTokenHash`.
- **`Address`**: One-to-many saved delivery addresses per user with `isDefault` support.
- **`Category`**: Manageable spice categories (`Whole Spices`, `Ground Spices`, `Blended Masalas`, `Everyday Spices`, `Special Spice Blends`).
- **`Product`**: Core catalog metadata (`name`, `slug`, `sku`, `shortDescription`, `fullDescription`, `ingredients`, `usageInstructions`, `storageInstructions`, `isFeatured`, `isBestseller`, `averageRating`, `reviewCount`, SEO meta fields).
- **`ProductImage`**: Multi-image gallery per product with `sortOrder` and `isPrimary`.
- **`ProductVariant`**: Weight options (`50g`, `100g`, `200g`, `500g`, `1kg`) with individual `sku`, `regularPrice`, `salePrice`, and `stock`.
- **`Cart` & `CartItem`**: Persistent shopping cart linked to `Product` and `ProductVariant`.
- **`WishlistItem`**: Unique `(userId, productId)` wishlist entries.
- **`Coupon`**: Percentage or Fixed promotional coupons with `minOrderAmount`, `maxDiscountAmount`, `usageLimit`, `usedCount`, and `expiresAt`.
- **`Order` & `OrderItem`**: Immutable order snapshot (`addressSnapshot` JSON, `subtotal`, `discountAmount`, `shippingCharge`, `taxAmount`, `taxRate`, `totalAmount`, `paymentMethod`, `paymentStatus`, `orderStatus`, Razorpay IDs/signature, `shippingCarrier`, `trackingNumber`).
- **`Review`**: Unique `(productId, userId)` customer reviews with `isVerifiedPurchase` and `isApproved`.
- **`Banner` & `CmsContent`**: Admin-managed hero/promo banners and CMS page content blocks (`our_story`, `why_choose_us`, `quality_focus`, `about_us`, `privacy_policy`, `terms_and_conditions`, `shipping_return_policy`, `faq`).
- **`StoreSettings`**: Singleton store configuration (announcement bar, GST rate %, shipping flat rate, free shipping threshold, COD toggle & fee, business address & GSTIN).
- **`NewsletterSubscriber` & `ContactMessage`**: Marketing opt-ins and customer support inquiries.
