'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Instagram,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { engagementApi } from '@/lib/api';
import type { Banner, Category, CmsContent, Product, Review } from '@/types';
import { AssetImage } from './AssetImage';
import { FadeUp, GoldDivider } from './MotionPrimitives';
import { ProductCard } from './ProductCard';

interface HomeClientProps {
  categories: Category[];
  bestsellers: Product[];
  featured: Product[];
  banners: Banner[];
  reviews: Review[];
  cmsMap: Record<string, CmsContent>;
}

const DEFAULT_CATEGORIES: Category[] = [
  { id: 'c1', name: 'Whole Spices', slug: 'whole-spices', description: 'Sun-dried aromatic whole spices', sortOrder: 1, isActive: true, imageUrl: '/images/categories/whole-spices.jpg' },
  { id: 'c2', name: 'Ground Spices', slug: 'ground-spices', description: 'Cold-ground single-origin powders', sortOrder: 2, isActive: true, imageUrl: '/images/categories/ground-spices.jpg' },
  { id: 'c3', name: 'Blended Masalas', slug: 'blended-masalas', description: 'Heirloom roasted spice blends', sortOrder: 3, isActive: true, imageUrl: '/images/categories/blended-masalas.jpg' },
  { id: 'c4', name: 'Everyday Spices', slug: 'everyday-spices', description: 'Essential daily tadka & staples', sortOrder: 4, isActive: true, imageUrl: '/images/categories/everyday-spices.jpg' },
  { id: 'c5', name: 'Special Spice Blends', slug: 'special-spice-blends', description: 'Festive regional culinary masalas', sortOrder: 5, isActive: true, imageUrl: '/images/categories/special-spice-blends.jpg' },
];

export function HomeClient({
  categories,
  bestsellers,
  featured,
  banners,
  reviews,
  cmsMap,
}: HomeClientProps) {
  const { showToast, settings } = useStore();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const heroBanner = banners.find((b) => b.position === 'HERO');
  const displayCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await engagementApi.subscribeNewsletter(newsletterEmail);
      showToast(res.message);
      setNewsletterEmail('');
    } catch (err: any) {
      showToast(err.message || 'Could not subscribe right now', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const whyPillars: { title: string; detail: string }[] =
    cmsMap.why_choose_us?.metadataJson?.pillars || [
      {
        title: '100% Pure & Unadulterated',
        detail: 'Zero artificial colours, fillers, starch, or synthetic flavour oils.',
      },
      {
        title: 'Cold-Ground Freshness',
        detail: 'Low-temperature milling preserves volatile essential oils and natural colour.',
      },
      {
        title: 'Single-Origin Sourcing',
        detail: 'Direct partnerships with celebrated spice belts across India.',
      },
      {
        title: 'Aroma-Lock Packaging',
        detail: 'Hygienically sealed food-grade pouches keeping spices vibrant for months.',
      },
    ];

  return (
    <div className="overflow-x-hidden">
      {/* 1. HERO BANNER */}
      <section className="relative bg-emerald-gradient text-cream-brand border-b-2 border-gold-brand/60 overflow-hidden">
        {/* Subtle decorative filigree glow */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gold-brand/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-gold-brand/10 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-brand/50 bg-emerald-deep/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-light">
              <Sparkles className="h-3.5 w-3.5" />
              Single-Origin Indian Spices
            </div>

            <h1 className="font-serif text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl text-cream-brand">
              {heroBanner?.title || 'Discover the True Taste of India'}
            </h1>

            <p className="font-serif text-xl sm:text-2xl italic text-gold-light">
              {heroBanner?.subtitle || 'Pure Flavours, Naturally Yours.'}
            </p>

            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-cream-brand/85">
              Hand-harvested whole spices, vibrant cold-ground powders, and heirloom masalas crafted
              in small batches to preserve natural essential oils and authentic Indian aroma.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link href={heroBanner?.ctaLink || '/shop'} className="btn-gold">
                {heroBanner?.ctaText || 'Shop Now'} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/categories"
                className="inline-flex items-center gap-2 rounded-full border border-gold-brand/50 px-6 py-3 text-sm font-semibold text-cream-brand hover:bg-white/10 transition"
              >
                Explore Categories
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-gold-brand/25 max-w-lg">
              <div>
                <p className="font-serif text-2xl font-bold text-gold-light">100%</p>
                <p className="text-xs text-cream-brand/75">Natural & Unadulterated</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-gold-light">Small Batch</p>
                <p className="text-xs text-cream-brand/75">Cold-Milled Freshness</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-gold-light">Pan-India</p>
                <p className="text-xs text-cream-brand/75">Express Delivery & COD</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="relative mx-auto w-full max-w-lg rounded-3xl border-2 border-gold-brand/60 bg-emerald-deep/90 p-5 shadow-2xl">
              <div className="grid grid-cols-12 gap-4 items-center">
                <div className="col-span-5 flex flex-col items-center justify-center">
                  <img
                    src="/images/brand/logo.jpg"
                    alt="Sugandhini Spices Crest"
                    className="w-full h-auto max-w-[170px] object-contain rounded-full border-2 border-gold-brand/70 shadow-gold"
                  />
                </div>
                <div className="col-span-7 grid gap-3">
                  <Link
                    href="/products/garam-masala-whole"
                    className="group overflow-hidden rounded-2xl border border-gold-brand/40 bg-cream-card p-2 transition hover:border-gold-light"
                  >
                    <AssetImage
                      src="/images/products/garam-masala-whole.jpg"
                      alt="Sugandhini Garam Masala (Whole)"
                      fit="contain"
                      priority
                      className="h-32 w-full"
                    />
                    <p className="mt-1 text-center text-[11px] font-bold text-emerald-brand">
                      Garam Masala (Whole)
                    </p>
                  </Link>
                  <Link
                    href="/products/coriander-seeds"
                    className="group overflow-hidden rounded-2xl border border-gold-brand/40 bg-cream-card p-2 transition hover:border-gold-light"
                  >
                    <AssetImage
                      src="/images/products/coriander-seeds.jpg"
                      alt="Sugandhini Coriander Seeds"
                      fit="contain"
                      priority
                      className="h-28 w-full"
                    />
                    <p className="mt-1 text-center text-[11px] font-bold text-emerald-brand">
                      Coriander Seeds (Dhania)
                    </p>
                  </Link>
                </div>
              </div>
              <div className="mt-4 rounded-2xl border border-gold-brand/30 bg-emerald-brand/70 px-4 py-2.5 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-light">
                  Harvest Highlight • Actual Product Photography
                </p>
                <p className="font-serif text-sm font-bold text-cream-brand">
                  Whole Garam Masala &amp; Rajasthani Coriander Seeds
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. SHOP BY CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <FadeUp className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
            Curated Collections
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
            Shop by Categories
          </h2>
          <GoldDivider className="my-4" />
          <p className="text-sm text-charcoal-muted">
            From aromatic whole spices to daily tadka essentials and festive spice blends.
          </p>
        </FadeUp>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {displayCategories.map((cat, idx) => (
            <FadeUp key={cat.id} delay={idx * 0.05}>
              <Link
                href={`/categories/${cat.slug}`}
                className="luxury-card group flex flex-col overflow-hidden p-3 text-center h-full"
              >
                <div className="aspect-square w-full overflow-hidden rounded-xl bg-cream-warm border border-gold-brand/20">
                  <AssetImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    fit="cover"
                    slotLabel={cat.name}
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="pt-4 pb-2 px-1 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-emerald-brand group-hover:text-gold-muted transition">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="mt-1 text-xs text-charcoal-muted line-clamp-2">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <span className="mt-3 inline-flex items-center justify-center gap-1 text-xs font-semibold text-emerald-brand">
                    Explore <ArrowRight className="h-3.5 w-3.5 text-gold-muted" />
                  </span>
                </div>
              </Link>
            </FadeUp>
          ))}
        </div>
      </section>

      {/* 3. BEST SELLING PRODUCTS */}
      <section className="bg-cream-warm/60 border-y border-gold-brand/25 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
                Kitchen Favourites
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
                Best Selling Products
              </h2>
            </div>
            <Link href="/shop?sort=bestseller" className="btn-outline py-2.5 px-5 text-xs">
              View All Bestsellers <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {bestsellers.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {bestsellers.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="luxury-card p-8 text-center">
              <p className="font-serif text-xl text-emerald-brand">
                Connect your PostgreSQL database and run <code className="text-sm">npm run prisma:seed</code> to display best-selling products here.
              </p>
              <Link href="/shop" className="btn-primary mt-4">
                Go to Shop
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 4. FEATURED PRODUCTS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
              Chef&apos;s Selection
            </p>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
              Featured Spices
            </h2>
          </div>
          <Link href="/shop?featured=true" className="btn-outline py-2.5 px-5 text-xs">
            Browse Featured <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {featured.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 5. WHY CHOOSE SUGANDHINI SPICES */}
      <section className="bg-emerald-brand text-cream-brand py-16 border-y-2 border-gold-brand/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeUp className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-light">
              The Sugandhini Promise
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold">
              {cmsMap.why_choose_us?.title || 'Why Choose Sugandhini Spices?'}
            </h2>
            <GoldDivider className="my-4" />
            <p className="text-sm text-cream-brand/80">
              {cmsMap.why_choose_us?.content ||
                'From farm-gate procurement to aroma-lock packaging, every pack undergoes strict purity, moisture, and essential-oil checks.'}
            </p>
          </FadeUp>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {whyPillars.map((pillar, i) => {
              const Icons = [Leaf, Sparkles, Award, PackageCheck];
              const Icon = Icons[i % Icons.length];
              return (
                <FadeUp key={pillar.title} delay={i * 0.08}>
                  <div className="h-full rounded-2xl border border-gold-brand/40 bg-emerald-deep/70 p-6 hover:border-gold-light transition">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-gold-brand/40 bg-gold-brand/15 text-gold-light">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-gold-light">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-cream-brand/80">
                      {pillar.detail}
                    </p>
                  </div>
                </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. 100% QUALITY FOCUS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="luxury-card overflow-hidden grid lg:grid-cols-12 items-center">
          <div className="p-8 sm:p-12 lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-brand/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-brand">
              <ShieldCheck className="h-4 w-4 text-gold-muted" />
              100% Quality Focus
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
              {cmsMap.quality_focus?.title || 'Every Batch Lab-Tested for Purity & Aroma'}
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-charcoal-muted">
              {cmsMap.quality_focus?.content ||
                'Every harvest lot is screened for purity, volatile oil richness, moisture balance, and food safety before it earns the Sugandhini crest.'}
            </p>
            <ul className="grid sm:grid-cols-2 gap-3 pt-2 text-sm font-medium text-emerald-brand">
              {[
                'Zero Artificial Colours or Dyes',
                'No Starch, Husk, or Fillers',
                'Hygienically Sortex Cleaned',
                'Aroma-Sealed Freshness Pouches',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-gold-muted shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-5 h-72 lg:h-full min-h-[280px] bg-emerald-deep border-t lg:border-t-0 lg:border-l border-gold-brand/25">
            <AssetImage
              src="/images/banners/promo-whole-spices.svg"
              alt="100% Pure Quality Indian Spices"
              fit="cover"
              slotLabel="Quality & Freshness Showcase"
              className="h-full w-full"
            />
          </div>
        </div>
      </section>

      {/* 7. OUR STORY */}
      <section className="bg-cream-warm/70 border-y border-gold-brand/25 py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <FadeUp>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
              Our Heritage
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
              {cmsMap.our_story?.title || 'Rooted in Indian Spice Heritage'}
            </h2>
            <GoldDivider className="my-5" />
            <p className="text-base leading-relaxed text-charcoal-brand/90">
              {cmsMap.our_story?.content ||
                'Born from a legacy of spice merchants who believed aroma should never be compromised, Sugandhini Spices partners directly with single-origin farmers across Unjha, Ramganj Mandi, Idukki, Kashmir, and Meghalaya.'}
            </p>
            <Link href="/about" className="btn-primary mt-7">
              Read Our Full Story <ArrowRight className="h-4 w-4" />
            </Link>
          </FadeUp>
        </div>
      </section>

      {/* 8. CUSTOMER REVIEWS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <FadeUp className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
            Trusted by Home Chefs
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
            Customer Reviews
          </h2>
          <GoldDivider className="my-4" />
        </FadeUp>

        <div className="grid gap-6 md:grid-cols-3">
          {(reviews.length > 0
            ? reviews.slice(0, 3)
            : [
                {
                  id: 'r1',
                  rating: 5,
                  title: 'Unmatched aroma as soon as you open the pack',
                  comment:
                    'The whole Garam Masala has plump green cardamom and fragrant cloves. Dry-roasting it fills the whole house.',
                  user: { name: 'Ananya Deshmukh' },
                  product: { name: 'Garam Masala (Whole)', slug: 'garam-masala-whole' },
                  isVerifiedPurchase: true,
                },
                {
                  id: 'r2',
                  rating: 5,
                  title: 'Clean, citrusy Coriander Seeds',
                  comment:
                    'Zero dust or twigs. Fresh golden-green dhania sabut that elevates everyday sabzis.',
                  user: { name: 'Meera Nair' },
                  product: { name: 'Coriander Seeds', slug: 'coriander-seeds' },
                  isVerifiedPurchase: true,
                },
                {
                  id: 'r3',
                  rating: 5,
                  title: 'Vibrant natural colour',
                  comment:
                    'Lakadong Turmeric and Kashmiri Chilli give rich authentic colour without any artificial dye.',
                  user: { name: 'Vikram Kulkarni' },
                  product: { name: 'Lakadong Turmeric Powder', slug: 'lakadong-turmeric-powder' },
                  isVerifiedPurchase: true,
                },
              ]
          ).map((review: any) => (
            <div key={review.id} className="luxury-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 text-gold-brand mb-3">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-gold-brand" />
                  ))}
                </div>
                {review.title && (
                  <h3 className="font-serif text-lg font-bold text-emerald-brand">
                    &ldquo;{review.title}&rdquo;
                  </h3>
                )}
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                  {review.comment}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-gold-brand/20 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-emerald-brand">{review.user?.name || 'Verified Customer'}</p>
                  {review.product && (
                    <Link
                      href={`/products/${review.product.slug}`}
                      className="text-gold-muted hover:underline"
                    >
                      {review.product.name}
                    </Link>
                  )}
                </div>
                {review.isVerifiedPurchase && (
                  <span className="rounded-full bg-emerald-brand/10 px-2.5 py-0.5 font-semibold text-emerald-brand">
                    Verified Buyer
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 9. INSTAGRAM / SOCIAL + 10. NEWSLETTER */}
      <section className="bg-cream-warm/70 border-t border-gold-brand/25 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Instagram / Social Showcase */}
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
                  @sugandhinispices
                </p>
                <h2 className="mt-1 font-serif text-3xl font-bold text-emerald-brand">
                  From Indian Kitchens &amp; Spice Trails
                </h2>
              </div>
              <a
                href={settings?.instagramUrl || 'https://instagram.com'}
                target="_blank"
                rel="noreferrer"
                className="btn-outline py-2.5 px-5 text-xs"
              >
                <Instagram className="h-4 w-4" /> Follow on Instagram
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Garam Masala (Whole)', img: '/images/products/garam-masala-whole.jpg' },
                { label: 'Coriander Seeds Harvest', img: '/images/products/coriander-seeds.jpg' },
                { label: 'Kashmiri Red Chilli', img: '/images/products/kashmiri-red-chilli-powder.jpg' },
                { label: 'Lakadong Haldi Rituals', img: '/images/products/lakadong-turmeric-powder.jpg' },
              ].map((tile) => (
                <Link
                  key={tile.label}
                  href="/shop"
                  className="group relative aspect-square overflow-hidden rounded-2xl border border-gold-brand/30 bg-cream-card"
                >
                  <AssetImage
                    src={tile.img}
                    alt={tile.label}
                    fit="contain"
                    slotLabel={tile.label}
                    className="h-full w-full p-2 transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-emerald-deep/90 to-transparent p-3 opacity-0 group-hover:opacity-100 transition">
                    <p className="text-xs font-semibold text-cream-brand">{tile.label}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Newsletter */}
          <div className="rounded-3xl bg-emerald-gradient border-2 border-gold-brand/50 p-8 sm:p-12 text-center text-cream-brand shadow-luxury">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-light">
              The Spice Circle
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold">
              Receive Harvest Releases &amp; Heirloom Recipes
            </h2>
            <p className="mt-3 max-w-xl mx-auto text-sm text-cream-brand/80">
              Subscribe for seasonal spice drops, regional recipes, and exclusive subscriber offers.
            </p>

            <form
              onSubmit={handleSubscribe}
              className="mt-7 mx-auto flex max-w-md flex-col sm:flex-row gap-3"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 rounded-full border border-gold-brand/50 bg-white/95 px-5 py-3 text-sm text-charcoal-brand placeholder:text-charcoal-muted focus:outline-none focus:ring-2 focus:ring-gold-brand"
              />
              <button type="submit" disabled={subscribing} className="btn-gold px-7">
                {subscribing ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
