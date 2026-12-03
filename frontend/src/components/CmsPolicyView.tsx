import React from 'react';
import Link from 'next/link';
import { GoldDivider } from './MotionPrimitives';
import { serverFetch } from '@/lib/api';
import type { CmsContent } from '@/types';

export async function CmsPolicyView({
  cmsKey,
  eyebrow,
  fallbackTitle,
  fallbackParagraphs,
}: {
  cmsKey: string;
  eyebrow: string;
  fallbackTitle: string;
  fallbackParagraphs: string[];
}) {
  const cms = await serverFetch<CmsContent>(`/cms/content/${cmsKey}`, 60);
  const title = cms?.title || fallbackTitle;
  const paragraphs = cms?.content
    ? cms.content.split(/\n+/).filter(Boolean)
    : fallbackParagraphs;

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">{eyebrow}</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-emerald-brand">
          {title}
        </h1>
        <GoldDivider className="my-4" />
      </div>

      <article className="luxury-card p-8 sm:p-10 space-y-5 text-base leading-relaxed text-charcoal-brand">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}

        <div className="pt-6 border-t border-gold-brand/25 flex flex-wrap gap-3">
          <Link href="/shop" className="btn-primary py-2.5 px-5 text-xs">
            Explore Our Spices
          </Link>
          <Link href="/contact" className="btn-outline py-2.5 px-5 text-xs">
            Have Questions? Contact Us
          </Link>
        </div>
      </article>
    </div>
  );
}
