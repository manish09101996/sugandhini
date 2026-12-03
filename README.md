# Sugandhini Spices — Premium E-Commerce Platform

> **Pure Flavours, Naturally Yours.**

A complete, production-ready full-stack e-commerce platform for **Sugandhini Spices**, built with **Next.js (App Router, TypeScript, Tailwind CSS, Framer Motion)** and **NestJS (REST API, Prisma ORM, PostgreSQL, JWT + Refresh Token Auth, RBAC, Razorpay, Cloudinary, Nodemailer)**.

---

## Project Structure

```text
sugandhini/
├── backend/                  # NestJS REST API + Prisma + PostgreSQL
│   ├── prisma/
│   │   ├── schema.prisma     # Complete PostgreSQL schema
│   │   └── seed.ts           # Categories, products, coupons, CMS, sample orders, users
│   └── src/
│       ├── admin/            # Analytics KPIs, revenue chart data, customer management
│       ├── auth/             # JWT access & refresh tokens, bcryptjs hashing
│       ├── cart/             # Persistent cart + guest cart merge + server totals
│       ├── categories/       # Category CRUD
│       ├── cms/              # Banners, CMS blocks, policy pages, store settings
│       ├── common/           # Guards (JWT, Roles), decorators, pricing & sanitization utils
│       ├── coupons/          # Promo code validation & CRUD
│       ├── engagement/       # Contact Us & Newsletter subscriptions
│       ├── mail/             # Nodemailer order confirmation & status emails
│       ├── orders/           # Checkout, stock transactions, tracking, GST invoice data
│       ├── payments/         # Razorpay order creation, HMAC-SHA256 verification & webhook
│       ├── prisma/           # Global PrismaService
│       ├── products/         # Catalog search/filter/pagination & variant CRUD
│       ├── reviews/          # Verified reviews & admin moderation
│       ├── upload/           # Cloudinary upload (with local /uploads dev fallback)
│       ├── users/            # Customer profile & multiple addresses CRUD
│       └── wishlist/         # Wishlist toggle & management
├── frontend/                 # Next.js 16 App Router Storefront & Admin Panel
│   ├── public/images/        # Drop-in brand logo & real product photographs
│   └── src/
│       ├── app/              # All 16 storefront pages + /admin + sitemap.ts + robots.ts
│       ├── components/       # Header, Footer, CartDrawer, ProductCard, AssetImage, Admin panels
│       ├── context/          # StoreContext (Auth, Cart, Wishlist, Toasts, Settings)
│       └── lib/              # API client with auto token refresh, INR formatting
└── docs/
    ├── API_DOCUMENTATION.md
    └── DATABASE_SCHEMA.md
```

---

## Brand Assets Setup

1. Place your original Sugandhini Spices logo at:
   `frontend/public/images/brand/logo.png`
   *(Rendered with `object-contain` and auto width so it is never stretched or cropped.)*
2. Place your actual product photographs in `frontend/public/images/products/` (see `frontend/public/images/ASSET_GUIDE.md` for filenames such as `garam-masala-whole.jpg` and `coriander-seeds.jpg`), OR upload product & banner photographs directly via **Admin Dashboard → Products / Banners** (supports Cloudinary or local `/uploads`).

---

## Setup Instructions

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in both `backend/` and `frontend/`:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env.local
```

Update `backend/.env` with your PostgreSQL `DATABASE_URL` (local PostgreSQL or Neon/Supabase), strong JWT secrets, and optional Razorpay, Cloudinary, and SMTP credentials.

### 2. Initialize PostgreSQL & Seed Sample Data

```powershell
cd backend
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
```

### 3. Start Backend & Frontend

In terminal 1 (NestJS API on port `4000`):
```powershell
cd backend
npm run start:dev
```
Swagger OpenAPI documentation will be live at `http://localhost:4000/api/docs`.

In terminal 2 (Next.js Storefront on port `3000`):
```powershell
cd frontend
npm install
npm run dev
```

---

## Seeded Test Accounts

- **Admin Panel (`/admin`)**: `admin@sugandhinispices.com` / `Admin@123456`
- **Customer Account (`/account`)**: `customer@sugandhinispices.com` / `Customer@123456`
- **Promo Coupons**: `PURE10` (10% off min ₹499, max ₹250) and `WELCOME150` (₹150 off min ₹999)
