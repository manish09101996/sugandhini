'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatINR, getDiscountPercent, getEffectivePrice } from '@/lib/format';
import type { Product } from '@/types';
import { AssetImage } from './AssetImage';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, isInWishlist } = useStore();
  const variants = product.variants || [];
  const defaultVariant =
    variants.find((v) => v.weightLabel === '100g') || variants[0] || null;
  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariant?.id || '');
  const [adding, setAdding] = useState(false);

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) || defaultVariant;

  const saved = isInWishlist(product.id);
  const effectivePrice = activeVariant ? getEffectivePrice(activeVariant) : 0;
  const regularPrice = activeVariant ? Number(activeVariant.regularPrice) : 0;
  const discount = activeVariant
    ? getDiscountPercent(activeVariant.regularPrice, activeVariant.salePrice)
    : 0;

  const primaryImg = product.images?.[0]?.url;

  const handleAdd = async () => {
    if (!activeVariant) return;
    setAdding(true);
    try {
      await addToCart(product, activeVariant, 1);
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      className="luxury-card group flex flex-col overflow-hidden"
    >
      {/* Image Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-cream-warm/60 to-cream-card border-b border-gold-brand/20">
        <Link href={`/products/${product.slug}`} className="block h-full w-full p-4">
          <AssetImage
            src={primaryImg}
            alt={product.name}
            fit="contain"
            slotLabel={product.name}
            className="h-full w-full transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.isBestseller && (
            <span className="rounded-full bg-emerald-brand px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-light shadow-sm">
              Bestseller
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-full bg-gold-gradient px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-deep shadow-sm">
              {discount}% OFF
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-gold-brand/40 bg-white/90 text-emerald-brand shadow-sm transition hover:scale-105 hover:border-gold-brand"
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-red-500 text-red-500' : ''}`} />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-gold-muted">
          <Link href={`/categories/${product.category?.slug || ''}`} className="hover:underline">
            {product.category?.name || 'Spices'}
          </Link>
          {product.averageRating > 0 && (
            <span className="inline-flex items-center gap-1 text-emerald-brand">
              <Star className="h-3.5 w-3.5 fill-gold-brand text-gold-brand" />
              {product.averageRating.toFixed(1)}
            </span>
          )}
        </div>

        <Link href={`/products/${product.slug}`} className="mt-1.5">
          <h3 className="font-serif text-xl font-bold text-emerald-brand group-hover:text-emerald-soft transition line-clamp-1">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted line-clamp-2">
          {product.shortDescription}
        </p>

        {/* Weight Selector */}
        {variants.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVariantId(v.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  activeVariant?.id === v.id
                    ? 'bg-emerald-brand text-gold-light border border-emerald-brand'
                    : 'border border-emerald-brand/20 bg-white text-emerald-brand hover:border-gold-brand'
                }`}
              >
                {v.weightLabel}
              </button>
            ))}
          </div>
        )}

        {/* Price + Add to Cart */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-gold-brand/15">
          <div>
            <span className="text-lg font-bold text-emerald-brand">
              {formatINR(effectivePrice)}
            </span>
            {discount > 0 && (
              <span className="ml-1.5 text-xs text-charcoal-muted line-through">
                {formatINR(regularPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!activeVariant || activeVariant.stock <= 0 || adding}
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-brand px-4 py-2 text-xs font-semibold text-cream-brand transition hover:bg-emerald-deep disabled:opacity-50"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-gold-light" />
            {activeVariant && activeVariant.stock <= 0 ? 'Sold Out' : adding ? 'Adding...' : 'Add'}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
