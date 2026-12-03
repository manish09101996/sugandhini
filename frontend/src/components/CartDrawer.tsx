'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatINR, getEffectivePrice } from '@/lib/format';
import { AssetImage } from './AssetImage';

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartQuantity, removeCartItem, settings } = useStore();

  const freeThreshold = Number(settings?.freeShippingThreshold || 799);
  const remainingForFree = Math.max(0, freeThreshold - cart.summary.subtotal);

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-50 bg-emerald-deep/60 backdrop-blur-sm no-print"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-cream-brand shadow-2xl border-l border-gold-brand/40 no-print"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gold-brand/30 bg-emerald-brand px-5 py-4 text-cream-brand">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-gold-light" />
                <h2 className="font-serif text-xl font-bold">Your Spice Bag</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-full p-1.5 text-cream-brand/80 hover:bg-white/10 hover:text-white"
                aria-label="Close Cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {cart.items.length > 0 && (
              <div className="bg-cream-warm px-5 py-3 border-b border-gold-brand/20">
                <p className="text-xs font-medium text-emerald-brand">
                  {remainingForFree === 0
                    ? '✦ You unlocked complimentary Pan-India shipping!'
                    : `Add ${formatINR(remainingForFree)} more for complimentary Pan-India shipping`}
                </p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-emerald-brand/15">
                  <div
                    className="h-full bg-gold-gradient transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (cart.summary.subtotal / freeThreshold) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-gold-brand/40 bg-emerald-brand/5 text-emerald-brand">
                    <ShoppingBag className="h-8 w-8 text-gold-muted" />
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-emerald-brand">
                    Your spice bag is empty
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-charcoal-muted">
                    Explore whole spices, aromatic blends, and single-origin masalas crafted for Indian kitchens.
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setCartOpen(false)}
                    className="btn-primary mt-6"
                  >
                    Explore Spices
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.items.map((item) => {
                    const price = getEffectivePrice(item.variant);
                    return (
                      <div
                        key={item.id}
                        className="flex gap-3.5 rounded-xl border border-gold-brand/25 bg-cream-card p-3"
                      >
                        <Link
                          href={`/products/${item.product.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-cream-warm border border-gold-brand/20"
                        >
                          <AssetImage
                            src={item.product.images[0]?.url}
                            alt={item.product.name}
                            fit="contain"
                            className="h-full w-full p-1"
                          />
                        </Link>
                        <div className="flex flex-1 flex-col justify-between min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link
                                href={`/products/${item.product.slug}`}
                                onClick={() => setCartOpen(false)}
                                className="font-serif text-base font-bold text-emerald-brand hover:underline line-clamp-1"
                              >
                                {item.product.name}
                              </Link>
                              <span className="inline-block mt-0.5 rounded-full bg-emerald-brand/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-brand">
                                {item.variant.weightLabel}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCartItem(item.id)}
                              className="text-charcoal-muted hover:text-red-600 p-1"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-full border border-emerald-brand/20 bg-white">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                                className="px-2.5 py-1 text-emerald-brand hover:bg-emerald-brand/5 rounded-l-full"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                                className="px-2.5 py-1 text-emerald-brand hover:bg-emerald-brand/5 rounded-r-full"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <p className="text-sm font-bold text-emerald-brand">
                              {formatINR(price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            {cart.items.length > 0 && (
              <div className="border-t border-gold-brand/30 bg-cream-card p-5 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-charcoal-muted">Subtotal</span>
                  <span className="font-bold text-emerald-brand text-base">
                    {formatINR(cart.summary.subtotal)}
                  </span>
                </div>
                <p className="text-[11px] text-charcoal-muted">
                  Taxes & shipping calculated at checkout. Coupons can be applied in cart or checkout.
                </p>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="btn-outline py-2.5 text-xs"
                  >
                    View Cart
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="btn-gold py-2.5 text-xs"
                  >
                    Checkout <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
