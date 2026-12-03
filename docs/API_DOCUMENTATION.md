# Sugandhini Spices — REST API Documentation

Base URL: `http://localhost:4000/api/v1`  
Interactive Swagger UI: `http://localhost:4000/api/docs`

## Authentication & Security
- Bearer JWT (`Authorization: Bearer <accessToken>`)
- Access token TTL: `15m`, Refresh token TTL: `7d` (hashed & revocable in `User.refreshTokenHash`)
- Role-based access control (`CUSTOMER`, `ADMIN`)
- Global rate limiting (`120 req/min` default, stricter limits on `/auth/login` and `/auth/register`)
- Helmet security headers + `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`)

## Endpoints Summary

### Auth (`/auth`)
- `POST /auth/register` — Register customer account
- `POST /auth/login` — Login & receive `{ user, accessToken, refreshToken }`
- `POST /auth/refresh` — Rotate JWT access & refresh tokens
- `POST /auth/logout` — Revoke refresh token
- `GET /auth/me` — Get current user profile

### Users & Addresses (`/users`)
- `GET /users/profile` — Profile + saved addresses
- `PATCH /users/profile` — Update name/phone
- `PATCH /users/password` — Change password
- `GET /users/addresses` — List saved addresses
- `POST /users/addresses` — Add address
- `PATCH /users/addresses/:id` — Update address
- `DELETE /users/addresses/:id` — Delete address

### Categories (`/categories`)
- `GET /categories` — List active categories (`?includeInactive=true` for admin)
- `GET /categories/:slug` — Get category by slug
- `POST /categories` *(Admin)* — Create category
- `PATCH /categories/:id` *(Admin)* — Update category
- `DELETE /categories/:id` *(Admin)* — Delete category (blocked if products assigned)

### Products (`/products`)
- `GET /products` — Filter (`q`, `category`, `weight`, `featured`, `bestseller`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`)
- `GET /products/:slug` — Product detail + variants + images + approved reviews + related products
- `POST /products` *(Admin)* — Create product with variants & images
- `PATCH /products/:id` *(Admin)* — Update product, variants, prices, stock, images
- `DELETE /products/:id` *(Admin)* — Delete product

### Cart (`/cart`)
- `GET /cart` — Get cart + computed subtotal, coupon discount, shipping, COD fee, GST, total
- `POST /cart/items` — Add `{ productId, variantId, quantity }`
- `PATCH /cart/items/:itemId` — Update quantity (`0` deletes)
- `DELETE /cart/items/:itemId` — Remove item
- `POST /cart/merge` — Merge guest local cart on login
- `DELETE /cart` — Clear cart

### Wishlist (`/wishlist`)
- `GET /wishlist` — List saved products
- `POST /wishlist/:productId` — Toggle wishlist item
- `DELETE /wishlist/:productId` — Remove item

### Coupons (`/coupons`)
- `POST /coupons/validate` — Validate `{ code, subtotal }`
- `GET /coupons` *(Admin)* — List coupons
- `POST /coupons` *(Admin)* — Create coupon
- `PATCH /coupons/:id` *(Admin)* — Update coupon
- `DELETE /coupons/:id` *(Admin)* — Delete coupon

### Orders (`/orders`)
- `POST /orders` — Place order (`addressId` or `shippingAddress`, `paymentMethod`: `RAZORPAY` | `COD`, `couponCode`)
- `GET /orders/my` — Customer order history
- `GET /orders/:id` — Order detail (owner or Admin)
- `GET /orders/:id/invoice` — Structured GST invoice payload
- `GET /orders/admin/all` *(Admin)* — List/filter all orders
- `PATCH /orders/admin/:id/status` *(Admin)* — Update `orderStatus`, `paymentStatus`, `shippingCarrier`, `trackingNumber`

### Razorpay Payments (`/payments`)
- `POST /payments/razorpay/create-order` — Create Razorpay order for pending order
- `POST /payments/razorpay/verify` — Verify `HMAC-SHA256` signature and mark order `PAID` & `CONFIRMED`
- `POST /payments/razorpay/webhook` — Verify `x-razorpay-signature` and process `payment.captured`

### Reviews (`/reviews`)
- `GET /reviews/highlights` — Top approved reviews for homepage
- `POST /reviews` — Submit or update product review (verifies purchase)
- `GET /reviews/admin` *(Admin)* — List all reviews
- `PATCH /reviews/:id/moderate` *(Admin)* — Approve/hide review
- `DELETE /reviews/:id` *(Admin)* — Delete review

### CMS, Banners & Store Settings (`/cms`)
- `GET /cms/banners` / `POST /cms/banners` / `PATCH /cms/banners/:id` / `DELETE /cms/banners/:id`
- `GET /cms/content` / `GET /cms/content/:key` / `PATCH /cms/content/:key`
- `GET /cms/settings` / `PATCH /cms/settings`

### Media Upload (`/upload`)
- `POST /upload/image` *(Admin)* — Multipart image upload (`Cloudinary` or `/uploads` local fallback)

### Admin Analytics & Customers (`/admin`)
- `GET /admin/analytics` *(Admin)* — Total sales, orders, customers, products, 6-month revenue series, recent orders, low-stock alerts
- `GET /admin/customers` *(Admin)* — Customers list with order metrics
- `PATCH /admin/customers/:id/status` *(Admin)* — Activate/suspend customer

### Contact & Newsletter
- `POST /contact` / `GET /contact/admin` / `PATCH /contact/admin/:id`
- `POST /newsletter/subscribe` / `GET /newsletter/admin`
