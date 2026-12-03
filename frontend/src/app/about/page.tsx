import type { Metadata } from 'next';
import Link from 'next/link';
import { Award, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { AssetImage } from '@/components/AssetImage';
import { GoldDivider } from '@/components/MotionPrimitives';
import { serverFetch } from '@/lib/api';
import type { CmsContent } from '@/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about Sugandhini Spices — single-origin sourcing, small-batch cold milling, and our mission to deliver pure Indian flavours.',
};

export default async function AboutPage() {
  const [aboutCms, storyCms] = await Promise.all([
    serverFetch<CmsContent>('/cms/content/about_us', 60),
    serverFetch<CmsContent>('/cms/content/our_story', 60),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-16">
      <div className="text-center max-w-3xl mx-auto">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
          Pure Flavours, Naturally Yours.
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-emerald-brand">
          {aboutCms?.title || 'About Sugandhini Spices'}
        </h1>
        <GoldDivider className="my-4" />
        <p className="text-base leading-relaxed text-charcoal-muted">
          {aboutCms?.content ||
            'Sugandhini Spices was founded with a singular mission: to bring unadulterated, deeply aromatic Indian spices back to modern dining tables.'}
        </p>
      </div>

      <div className="luxury-card overflow-hidden grid lg:grid-cols-12 items-center">
        <div className="lg:col-span-6 aspect-[4/3] bg-cream-warm border-b lg:border-b-0 lg:border-r border-gold-brand/25">
          <AssetImage
            src="/images/banners/hero-spices.jpg"
            alt="Sugandhini Spices Heritage"
            fit="cover"
            slotLabel="Sugandhini Spices Heritage & Sourcing"
            className="h-full w-full"
          />
        </div>
        <div className="lg:col-span-6 p-8 sm:p-12 space-y-5">
          <h2 className="font-serif text-3xl font-bold text-emerald-brand">
            {storyCms?.title || 'Rooted in Indian Spice Heritage'}
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-charcoal-muted">
            {storyCms?.content ||
              'From the cumin fields of Unjha to the cardamom hills of Idukki and turmeric valleys of Meghalaya, we source each harvest directly at peak maturity and seal every pack in small batches.'}
          </p>
          <Link href="/shop" className="btn-gold">
            Shop Our Collection
          </Link>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: Leaf,
            title: 'Single-Origin Harvests',
            text: 'Each spice comes from the Indian region famed for its finest aroma and oil content.',
          },
          {
            icon: Sparkles,
            title: 'Cold-Ground Milling',
            text: 'Low-temperature grinding locks in volatile essential oils and natural colour.',
          },
          {
            icon: ShieldCheck,
            title: 'Zero Adulteration',
            text: 'No artificial colours, anti-caking fillers, starch, or synthetic extracts.',
          },
          {
            icon: Award,
            title: 'Small-Batch Freshness',
            text: 'Packed hygienically in aroma-lock pouches shortly before reaching your kitchen.',
          },
        ].map((card) => (
          <div key={card.title} className="luxury-card p-6">
            <card.icon className="h-7 w-7 text-gold-muted mb-3" />
            <h3 className="font-serif text-xl font-bold text-emerald-brand">{card.title}</h3>
            <p className="mt-2 text-sm text-charcoal-muted leading-relaxed">{card.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
