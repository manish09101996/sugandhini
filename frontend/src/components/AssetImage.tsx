'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/format';

interface AssetImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fit?: 'contain' | 'cover';
  slotLabel?: string;
  priority?: boolean;
}

/**
 * Displays real product/category/banner photography without distorting aspect ratio.
 * If a `.jpg` path is not yet placed on disk, automatically tries its matching `.svg`
 * botanical spice illustration before falling back to an Emerald & Gold crest card.
 */
export function AssetImage({
  src,
  alt,
  className = 'w-full h-full',
  fit = 'contain',
  slotLabel,
  priority = false,
}: AssetImageProps) {
  const initial = resolveMediaUrl(src);
  const [currentSrc, setCurrentSrc] = useState(initial);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setCurrentSrc(resolveMediaUrl(src));
    setFailed(false);
  }, [src]);

  const handleError = () => {
    if (currentSrc && currentSrc.endsWith('.jpg')) {
      setCurrentSrc(currentSrc.replace(/\.jpg$/, '.svg'));
      return;
    }
    setFailed(true);
  };

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      handleError();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSrc]);

  if (!currentSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-emerald-brand via-emerald-soft to-emerald-deep border border-gold-brand/40 text-center p-5 text-cream-brand ${className}`}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-gold-brand/60 bg-emerald-deep/70 shadow-sm">
          <Sparkles className="h-5 w-5 text-gold-light" />
        </div>
        <p className="font-serif text-base font-bold text-gold-light line-clamp-2">
          {slotLabel || alt}
        </p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-cream-brand/75">
          Sugandhini Spices
        </p>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={currentSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      onError={handleError}
      className={`${className} ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
    />
  );
}
