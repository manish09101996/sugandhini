'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { AssetImage } from '@/components/AssetImage';
import { GoldDivider } from '@/components/MotionPrimitives';
import { useStore } from '@/context/StoreContext';
import { formatINR, getEffectivePrice } from '@/lib/format';

export default function WishlistPage() {
  const { wishlist, toggleWishlist, addToCart } = useStore();

  if (wishlist.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="luxury-card p-12">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold-brand/40 bg-emerald-brand/5 text-emerald-brand">
            <Heart className="h-8 w-8 text-gold-muted" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-brand">
            Your Wishlist is Empty
          </h1>
          <p className="mt-3 text-sm text-charcoal-muted max-w-md mx-auto">
            Save your favourite whole spices and masalas here to easily reorder anytime.
          </p>
          <Link href="/shop" className="btn-primary mt-7">
            Discover Spices
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <h1 className="font-serif text-4xl font-bold text-emerald-brand">My Saved Spices</h1>
        <GoldDivider className="my-3" />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {wishlist.map((entry) => {
          const product = entry.product;
          const defaultVar =
            product.variants?.find((v) => v.weightLabel === '100g') || product.variants?.[0];

          return (
            <div key={entry.id} className="luxury-card flex flex-col overflow-hidden p-4">
              <Link
                href={`/products/${product.slug}`}
                className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-cream-warm p-3 border border-gold-brand/20"
              >
                <AssetImage
                  src={product.images?.[0]?.url}
                  alt={product.name}
                  fit="contain"
                  className="h-full w-full"
                />
              </Link>
              <div className="pt-4 flex-1 flex flex-col justify-between">
                <div>
                  <Link
                    href={`/products/${product.slug}`}
                    className="font-serif text-xl font-bold text-emerald-brand hover:underline"
                  >
                    {product.name}
                  </Link>
                  {defaultVar && (
                    <p className="mt-1 text-sm font-bold text-emerald-brand">
                      {formatINR(getEffectivePrice(defaultVar))}{' '}
                      <span className="text-xs font-normal text-charcoal-muted">
                        ({defaultVar.weightLabel})
                      </span>
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2">
                  {defaultVar && (
                    <button
                      type="button"
                      onClick={() => addToCart(product, defaultVar, 1)}
                      className="btn-primary flex-1 py-2 px-3 text-xs"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" /> Move to Cart
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    className="rounded-full border border-red-200 p-2 text-red-600 hover:bg-red-50"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
