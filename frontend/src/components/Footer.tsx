'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { settings } = useStore();

  return (
    <footer className="bg-emerald-brand text-cream-brand border-t-2 border-gold-brand no-print">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <BrandLogo variant="light" heightClass="h-12" />
            <p className="text-sm leading-relaxed text-cream-brand/80">
              {settings?.tagline || 'Pure Flavours, Naturally Yours.'} Handpicked single-origin whole
              spices and heirloom masalas packed fresh with zero artificial colours or fillers.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-brand/40 bg-emerald-deep/70 px-3 py-1.5 text-xs text-gold-light">
              <ShieldCheck className="h-4 w-4" />
              100% Pure • FSSAI Certified Kitchen Standards
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="font-serif text-lg font-bold text-gold-light mb-4">Shop Spices</h3>
            <ul className="space-y-2.5 text-sm text-cream-brand/85">
              <li>
                <Link href="/shop" className="hover:text-gold-light transition">
                  Shop All Products
                </Link>
              </li>
              <li>
                <Link href="/categories/whole-spices" className="hover:text-gold-light transition">
                  Whole Spices
                </Link>
              </li>
              <li>
                <Link href="/categories/ground-spices" className="hover:text-gold-light transition">
                  Ground Spices
                </Link>
              </li>
              <li>
                <Link href="/categories/blended-masalas" className="hover:text-gold-light transition">
                  Blended Masalas
                </Link>
              </li>
              <li>
                <Link href="/categories/everyday-spices" className="hover:text-gold-light transition">
                  Everyday Spices
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/special-spice-blends"
                  className="hover:text-gold-light transition"
                >
                  Special Spice Blends
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care & Policies */}
          <div>
            <h3 className="font-serif text-lg font-bold text-gold-light mb-4">Customer Care</h3>
            <ul className="space-y-2.5 text-sm text-cream-brand/85">
              <li>
                <Link href="/about" className="hover:text-gold-light transition">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-gold-light transition">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-gold-light transition">
                  Track My Orders
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-gold-light transition">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/shipping-return-policy" className="hover:text-gold-light transition">
                  Shipping & Return Policy
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-gold-light transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-gold-light transition">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-serif text-lg font-bold text-gold-light mb-4">Get in Touch</h3>
            <ul className="space-y-3 text-sm text-cream-brand/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-gold-light shrink-0 mt-1" />
                <span>
                  {settings?.businessAddress ||
                    '42 Spice Heritage Lane, Unjha, Gujarat 384170, India'}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-gold-light shrink-0" />
                <span>{settings?.supportPhone || '+91 98765 43210'}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-gold-light shrink-0" />
                <span>{settings?.supportEmail || 'care@sugandhinispices.com'}</span>
              </li>
            </ul>
            <div className="mt-5">
              <p className="text-xs uppercase tracking-wider text-gold-light/90 font-semibold mb-2">
                Accepted Payments
              </p>
              <div className="flex flex-wrap gap-2 text-[11px]">
                {['Razorpay UPI', 'Cards', 'Net Banking', 'Cash on Delivery'].map((p) => (
                  <span
                    key={p}
                    className="rounded-md border border-gold-brand/30 bg-emerald-deep/70 px-2.5 py-1 text-cream-brand/90"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-gold-brand/25 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cream-brand/70">
          <p>© {new Date().getFullYear()} Sugandhini Spices. All rights reserved.</p>
          <p>Crafted in India • Pure Flavours, Naturally Yours.</p>
        </div>
      </div>
    </footer>
  );
}
