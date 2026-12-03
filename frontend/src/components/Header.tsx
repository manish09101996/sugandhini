'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronRight,
  Heart,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { BrandLogo } from './BrandLogo';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop Spices' },
  { href: '/categories', label: 'Categories' },
  { href: '/about', label: 'Our Story' },
  { href: '/contact', label: 'Contact' },
];

export function Header() {
  const { user, cart, wishlist, settings, setCartOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  const cartCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40 w-full no-print">
      {/* Top Announcement Bar */}
      {settings?.announcementActive !== false && (
        <div className="bg-emerald-brand text-cream-brand border-b border-gold-brand/40 px-4 py-2 text-center text-xs sm:text-sm font-medium tracking-wide">
          <span className="text-gold-light mr-2">✦</span>
          {settings?.announcementText ||
            'Complimentary Pan-India Shipping on orders above ₹799 • 100% Pure & Authentic Indian Spices'}
          <span className="text-gold-light ml-2">✦</span>
        </div>
      )}

      {/* Main Navigation Bar */}
      <div className="bg-cream-brand/95 backdrop-blur-md border-b border-gold-brand/30 shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex items-center justify-center rounded-lg p-2 text-emerald-brand hover:bg-emerald-brand/10 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          {/* Brand Logo */}
          <BrandLogo variant="dark" heightClass="h-12 sm:h-14" />

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7 shrink-0">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap text-sm font-semibold text-emerald-brand/90 hover:text-gold-muted transition-colors relative py-1 after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-0 after:bg-gold-brand after:transition-all hover:after:w-full"
              >
                {link.label}
              </Link>
            ))}
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border border-gold-brand bg-emerald-brand px-3.5 py-1.5 text-xs font-semibold text-gold-light hover:bg-emerald-deep transition"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Panel
              </Link>
            )}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Desktop Search */}
            <form onSubmit={handleSearchSubmit} className="hidden xl:flex items-center relative">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search spices..."
                className="w-44 rounded-full border border-emerald-brand/20 bg-white/85 py-1.5 pl-4 pr-9 text-xs text-charcoal-brand placeholder:text-charcoal-muted/60 focus:w-52 focus:border-gold-brand focus:outline-none transition-all"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-2.5 text-emerald-brand/70 hover:text-emerald-brand"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {/* Tablet/Mobile Search Toggle */}
            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="xl:hidden rounded-full p-2 text-emerald-brand hover:bg-emerald-brand/10"
              aria-label="Search spices"
            >
              <Search className="h-5 w-5" />
            </button>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              className="relative rounded-full p-2 text-emerald-brand hover:bg-emerald-brand/10 transition"
              aria-label="Wishlist"
            >
              <Heart className="h-5 w-5" />
              {wishlist.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-brand px-1 text-[10px] font-bold text-emerald-deep">
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Account */}
            <Link
              href={user ? '/account' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-full p-2 sm:px-3 sm:py-1.5 text-emerald-brand hover:bg-emerald-brand/10 transition whitespace-nowrap"
              aria-label={user ? 'My Account' : 'Sign In'}
            >
              <User className="h-5 w-5 shrink-0" />
              <span className="hidden sm:inline text-xs font-semibold max-w-[90px] truncate">
                {user ? user.name.split(' ')[0] : 'Sign In'}
              </span>
            </Link>

            {/* Cart Trigger */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-full bg-emerald-brand px-3.5 py-2 text-xs font-semibold text-cream-brand hover:bg-emerald-deep transition shadow-sm whitespace-nowrap"
              aria-label="Open Cart"
            >
              <ShoppingBag className="h-4 w-4 text-gold-light shrink-0" />
              <span className="hidden sm:inline">Cart</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-brand px-1 text-[11px] font-bold text-emerald-deep">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Tablet & Mobile Search Bar */}
        {searchOpen && (
          <div className="border-t border-gold-brand/20 px-4 py-3 xl:hidden">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Garam Masala, Coriander Seeds..."
                className="input-luxury py-2"
                autoFocus
              />
              <button type="submit" className="btn-primary py-2 px-4 text-xs">
                Go
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Mobile Left Slide-In Drawer Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-emerald-deep/60 backdrop-blur-sm lg:hidden"
            />

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed left-0 top-0 z-50 flex h-full w-72 max-w-[85vw] flex-col bg-cream-brand border-r-2 border-gold-brand/40 shadow-2xl lg:hidden"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between bg-emerald-brand px-4 py-4 text-cream-brand border-b border-gold-brand/40">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/images/brand/logo.jpg"
                    alt="Sugandhini Spices"
                    className="h-10 w-10 shrink-0 rounded-full border border-gold-brand/70 object-contain"
                  />
                  <div className="min-w-0">
                    <p className="font-serif text-base font-bold text-cream-brand truncate">
                      Sugandhini Spices
                    </p>
                    <p className="text-[9px] uppercase tracking-[0.15em] text-gold-light truncate">
                      Pure Flavours, Naturally Yours.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full p-1.5 text-cream-brand/80 hover:bg-white/10 hover:text-white"
                  aria-label="Close Menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer Search */}
              <div className="border-b border-gold-brand/20 bg-cream-warm/60 p-4">
                <form onSubmit={handleSearchSubmit} className="relative">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search spices..."
                    className="input-luxury py-2 pr-9 text-xs"
                  />
                  <button
                    type="submit"
                    aria-label="Search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-brand"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </form>
              </div>

              {/* Drawer Links */}
              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-emerald-brand hover:bg-emerald-brand/10 transition"
                  >
                    <span>{link.label}</span>
                    <ChevronRight className="h-4 w-4 text-gold-muted" />
                  </Link>
                ))}

                <div className="my-3 border-t border-gold-brand/25 pt-3 space-y-1">
                  <Link
                    href="/orders"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-emerald-brand hover:bg-emerald-brand/10 transition"
                  >
                    <Package className="h-4 w-4 text-gold-muted" />
                    <span>My Orders</span>
                  </Link>
                  <Link
                    href="/wishlist"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-emerald-brand hover:bg-emerald-brand/10 transition"
                  >
                    <span className="flex items-center gap-3">
                      <Heart className="h-4 w-4 text-gold-muted" />
                      <span>Wishlist</span>
                    </span>
                    {wishlist.length > 0 && (
                      <span className="rounded-full bg-gold-brand px-2 py-0.5 text-[10px] font-bold text-emerald-deep">
                        {wishlist.length}
                      </span>
                    )}
                  </Link>
                  <Link
                    href={user ? '/account' : '/login'}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-emerald-brand hover:bg-emerald-brand/10 transition"
                  >
                    <User className="h-4 w-4 text-gold-muted" />
                    <span>{user ? `My Account (${user.name.split(' ')[0]})` : 'Sign In / Register'}</span>
                  </Link>
                </div>

                {user?.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="mt-2 flex items-center gap-2.5 rounded-xl bg-emerald-brand px-4 py-3 text-sm font-semibold text-gold-light shadow-sm"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Admin Dashboard</span>
                  </Link>
                )}
              </nav>

              {/* Drawer Footer */}
              <div className="border-t border-gold-brand/25 bg-cream-warm/70 px-4 py-3 text-[11px] text-charcoal-muted">
                100% Pure &amp; Authentic Indian Spices
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
