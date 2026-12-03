'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Heart,
  Minus,
  Package,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { reviewsApi } from '@/lib/api';
import { formatINR, getDiscountPercent, getEffectivePrice } from '@/lib/format';
import type { Product, Review } from '@/types';
import { AssetImage } from './AssetImage';
import { ProductCard } from './ProductCard';

export function ProductDetailClient({ product }: { product: Product }) {
  const { user, addToCart, toggleWishlist, isInWishlist, showToast } = useStore();
  const router = useRouter();
  const images = product.images || [];
  const variants = product.variants || [];
  const defaultVariant = variants.find((v) => v.weightLabel === '100g') || variants[0];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariant?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'ingredients' | 'usage' | 'storage'>(
    'description',
  );
  const [adding, setAdding] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);

  // Review state
  const [reviews, setReviews] = useState<Review[]>(product.reviews || []);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const activeVariant = variants.find((v) => v.id === selectedVariantId) || defaultVariant;
  const effectivePrice = activeVariant ? getEffectivePrice(activeVariant) : 0;
  const regularPrice = activeVariant ? Number(activeVariant.regularPrice) : 0;
  const discount = activeVariant
    ? getDiscountPercent(activeVariant.regularPrice, activeVariant.salePrice)
    : 0;
  const saved = isInWishlist(product.id);

  const handleAddToCart = async () => {
    if (!activeVariant) return;
    setAdding(true);
    try {
      await addToCart(product, activeVariant, quantity);
    } finally {
      setAdding(false);
    }
  };

  const handleBuyNow = async () => {
    if (!activeVariant) return;
    setBuyingNow(true);
    try {
      await addToCart(product, activeVariant, quantity);
      router.push('/checkout');
    } finally {
      setBuyingNow(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Product link copied to clipboard', 'info');
    } catch {
      showToast('Share URL: ' + window.location.href, 'info');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to submit a review', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const created = await reviewsApi.create({
        productId: product.id,
        rating,
        title: reviewTitle || undefined,
        comment: reviewComment,
      });
      setReviews((prev) => {
        const filtered = prev.filter((r) => r.userId !== created.userId);
        return [created, ...filtered];
      });
      setReviewTitle('');
      setReviewComment('');
      showToast('Thank you! Your review has been published.');
    } catch (err: any) {
      showToast(err.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-charcoal-muted">
        <Link href="/" className="hover:text-emerald-brand">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-emerald-brand">
          Shop
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              href={`/categories/${product.category.slug}`}
              className="hover:text-emerald-brand"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-semibold text-emerald-brand">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="grid gap-8 lg:gap-12 lg:grid-cols-12 items-start">
        {/* Sticky Image Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-4">
          <div className="luxury-card relative aspect-[4/3] sm:aspect-square max-h-[460px] w-full overflow-hidden bg-gradient-to-b from-cream-warm/70 to-cream-card p-5 group">
            <AssetImage
              src={images[activeImageIdx]?.url}
              alt={images[activeImageIdx]?.altText || product.name}
              fit="contain"
              priority
              slotLabel={product.name}
              className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
            />

            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-gold-brand/40 bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-emerald-brand shadow-sm hover:bg-white transition"
              aria-label="Zoom image"
            >
              <ZoomIn className="h-3.5 w-3.5 text-gold-muted" />
              Zoom
            </button>

            {discount > 0 && (
              <span className="absolute left-3 top-3 rounded-full bg-gold-gradient px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-deep shadow-sm">
                {discount}% OFF
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square overflow-hidden rounded-xl border p-1.5 bg-cream-card transition ${
                    idx === activeImageIdx
                      ? 'border-gold-brand ring-2 ring-gold-brand/40'
                      : 'border-gold-brand/25 hover:border-gold-brand'
                  }`}
                >
                  <AssetImage
                    src={img.url}
                    alt={img.altText || product.name}
                    fit="contain"
                    className="h-full w-full"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/categories/${product.category?.slug || ''}`}
                  className="rounded-full bg-emerald-brand/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-brand"
                >
                  {product.category?.name}
                </Link>
                {product.isBestseller && (
                  <span className="rounded-full bg-gold-gradient px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-deep">
                    Bestseller
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1 text-xs font-semibold text-charcoal-muted hover:text-emerald-brand"
                aria-label="Share product"
              >
                <Share2 className="h-3.5 w-3.5" /> Share
              </button>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
              {product.name}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1 text-gold-brand">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < Math.round(product.averageRating || 5)
                        ? 'fill-gold-brand text-gold-brand'
                        : 'text-gold-brand/30'
                    }`}
                  />
                ))}
                <span className="ml-1.5 text-sm font-bold text-emerald-brand">
                  {(product.averageRating || 5).toFixed(1)}
                </span>
              </div>
              <a href="#reviews" className="text-xs font-medium text-charcoal-muted hover:underline">
                ({reviews.length} customer {reviews.length === 1 ? 'review' : 'reviews'})
              </a>
              <span className="text-xs text-charcoal-muted">
                SKU: <strong className="text-emerald-brand">{activeVariant?.sku || product.sku}</strong>
              </span>
            </div>
          </div>

          <p className="text-sm sm:text-base leading-relaxed text-charcoal-muted">
            {product.shortDescription}
          </p>

          {/* Price Card */}
          <div className="rounded-2xl border border-gold-brand/35 bg-cream-card p-4 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-bold text-emerald-brand">
              {formatINR(effectivePrice)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-base text-charcoal-muted line-through">
                  {formatINR(regularPrice)}
                </span>
                <span className="rounded-full bg-emerald-brand px-2.5 py-0.5 text-xs font-bold text-gold-light">
                  Save {discount}%
                </span>
              </>
            )}
            <span
              className={`ml-auto text-xs font-bold px-2.5 py-1 rounded-full ${
                activeVariant && activeVariant.stock > 0
                  ? 'bg-emerald-brand/10 text-emerald-brand'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {activeVariant && activeVariant.stock > 0
                ? `In Stock (${activeVariant.stock} packs)`
                : 'Out of Stock'}
            </span>
          </div>

          {/* Weight Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-brand mb-2.5">
              Select Pack Weight
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {variants.map((v) => {
                const selected = activeVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQuantity(1);
                    }}
                    className={`rounded-xl px-3 py-2.5 text-center transition border ${
                      selected
                        ? 'border-emerald-brand bg-emerald-brand text-gold-light shadow-sm'
                        : 'border-emerald-brand/20 bg-white text-emerald-brand hover:border-gold-brand'
                    }`}
                  >
                    <span className="block text-sm font-bold">{v.weightLabel}</span>
                    <span className="block text-[11px] opacity-85 mt-0.5">
                      {formatINR(getEffectivePrice(v))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-emerald-brand/25 bg-white px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 text-emerald-brand hover:bg-emerald-brand/5 rounded-full"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-9 text-center text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(activeVariant?.stock || 1, q + 1))
                  }
                  className="p-2 text-emerald-brand hover:bg-emerald-brand/5 rounded-full"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!activeVariant || activeVariant.stock <= 0 || adding}
                onClick={handleAddToCart}
                className="btn-gold flex-1"
              >
                <ShoppingBag className="h-4 w-4" />
                {activeVariant && activeVariant.stock <= 0
                  ? 'Out of Stock'
                  : adding
                    ? 'Adding...'
                    : `Add to Cart — ${formatINR(effectivePrice * quantity)}`}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-brand/50 bg-white text-emerald-brand hover:border-gold-brand transition"
                aria-label="Toggle wishlist"
              >
                <Heart className={`h-5 w-5 ${saved ? 'fill-red-500 text-red-500' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={!activeVariant || activeVariant.stock <= 0 || buyingNow}
              onClick={handleBuyNow}
              className="btn-primary w-full"
            >
              <Zap className="h-4 w-4 text-gold-light" />
              {buyingNow ? 'Preparing Checkout...' : 'Buy Now'}
            </button>
          </div>

          {/* Trust Signals */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-gold-brand/20 text-xs text-emerald-brand">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gold-muted shrink-0" />
              <span>100% Pure &amp; Unadulterated</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-gold-muted shrink-0" />
              <span>Small-Batch Fresh Harvest</span>
            </div>
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-gold-muted shrink-0" />
              <span>Razorpay UPI &amp; COD Available</span>
            </div>
          </div>

          {/* Detailed Tabs */}
          <div className="luxury-card p-5">
            <div className="flex flex-wrap gap-2 border-b border-gold-brand/20 pb-3">
              {[
                { id: 'description', label: 'Full Description' },
                { id: 'ingredients', label: 'Ingredients' },
                { id: 'usage', label: 'Usage' },
                { id: 'storage', label: 'Storage' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-emerald-brand text-gold-light'
                      : 'text-emerald-brand hover:bg-emerald-brand/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="pt-4 text-sm leading-relaxed text-charcoal-brand">
              {activeTab === 'description' && <p>{product.fullDescription}</p>}
              {activeTab === 'ingredients' && <p>{product.ingredients}</p>}
              {activeTab === 'usage' && <p>{product.usageInstructions}</p>}
              {activeTab === 'storage' && <p>{product.storageInstructions}</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-emerald-deep/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-3xl border-2 border-gold-brand/60 bg-cream-brand p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="absolute right-4 top-4 rounded-full bg-emerald-brand p-2 text-cream-brand hover:bg-emerald-deep"
              aria-label="Close zoom"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="aspect-square max-h-[75vh] w-full">
              <AssetImage
                src={images[activeImageIdx]?.url}
                alt={images[activeImageIdx]?.altText || product.name}
                fit="contain"
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* Reviews Section */}
      <section id="reviews" className="mt-16 pt-12 border-t border-gold-brand/30">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="luxury-card p-6">
              <h2 className="font-serif text-2xl font-bold text-emerald-brand">
                Share Your Culinary Experience
              </h2>
              <p className="mt-1 text-xs text-charcoal-muted">
                Rate the aroma, purity, and freshness of {product.name}.
              </p>

              <form onSubmit={handleReviewSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-emerald-brand mb-2">
                    Your Rating
                  </label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= rating
                              ? 'fill-gold-brand text-gold-brand'
                              : 'text-gold-brand/30'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-emerald-brand mb-1">
                    Review Title
                  </label>
                  <input
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="e.g., Amazing aroma and fresh whole spices"
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-emerald-brand mb-1">
                    Your Review
                  </label>
                  <textarea
                    required
                    minLength={5}
                    rows={4}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Tell fellow home cooks how you used this spice..."
                    className="input-luxury"
                  />
                </div>

                {user ? (
                  <button type="submit" disabled={submittingReview} className="btn-primary w-full">
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                ) : (
                  <Link href="/login" className="btn-outline w-full">
                    Sign In to Submit Review
                  </Link>
                )}
              </form>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-emerald-brand">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <div className="luxury-card p-8 text-center text-sm text-charcoal-muted">
                No reviews yet. Be the first to review {product.name}.
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="luxury-card p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-gold-brand">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-gold-brand" />
                      ))}
                    </div>
                    {rev.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-brand">
                        <CheckCircle2 className="h-3 w-3" /> Verified Purchase
                      </span>
                    )}
                  </div>
                  {rev.title && (
                    <h3 className="mt-2 font-serif text-lg font-bold text-emerald-brand">
                      {rev.title}
                    </h3>
                  )}
                  <p className="mt-1.5 text-sm leading-relaxed text-charcoal-muted">
                    {rev.comment}
                  </p>
                  <p className="mt-3 text-xs font-semibold text-emerald-brand">
                    {rev.user?.name || 'Customer'} •{' '}
                    <span className="font-normal text-charcoal-muted">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {product.related && product.related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-gold-brand/30">
          <h2 className="font-serif text-3xl font-bold text-emerald-brand mb-8">
            Pair With Other Pure Spices
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {product.related.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
