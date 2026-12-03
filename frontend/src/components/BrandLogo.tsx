'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  heightClass?: string;
  showWordmark?: boolean;
}

/**
 * Renders the provided Sugandhini Spices original logo preserving its exact aspect ratio
 * without stretching or cropping (`object-contain`, auto width).
 */
export function BrandLogo({
  variant = 'dark',
  heightClass = 'h-12',
  showWordmark = true,
}: BrandLogoProps) {
  const [imgMissing, setImgMissing] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setImgMissing(true);
    }
  }, []);

  return (
    <Link
      href="/"
      className="inline-flex items-center gap-3 shrink-0 focus:outline-none group"
      aria-label="Sugandhini Spices Home"
    >
      {!imgMissing ? (
        <img
          ref={imgRef}
          src="/images/brand/logo.jpg"
          alt="Sugandhini Spices — Pure Flavours, Naturally Yours."
          className={`${heightClass} w-auto shrink-0 object-contain rounded-full border border-gold-brand/60 shadow-sm transition-transform duration-300 group-hover:scale-[1.03]`}
          onError={() => setImgMissing(true)}
        />
      ) : (
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-gold-brand font-serif text-xl font-bold ${
            variant === 'light'
              ? 'bg-emerald-deep text-gold-light'
              : 'bg-emerald-brand text-gold-light'
          }`}
        >
          S
        </div>
      )}

      {showWordmark && (
        <div className="leading-tight hidden sm:block whitespace-nowrap">
          <span
            className={`block font-serif text-xl font-bold tracking-wide whitespace-nowrap ${
              variant === 'light' ? 'text-cream-brand' : 'text-emerald-brand'
            }`}
          >
            Sugandhini Spices
          </span>
          <span className="block text-[9.5px] uppercase tracking-[0.15em] text-gold-muted font-semibold whitespace-nowrap">
            Pure Flavours, Naturally Yours.
          </span>
        </div>
      )}
    </Link>
  );
}
