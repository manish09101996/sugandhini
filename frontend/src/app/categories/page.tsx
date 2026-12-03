import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AssetImage } from '@/components/AssetImage';
import { GoldDivider } from '@/components/MotionPrimitives';
import { serverFetch } from '@/lib/api';
import type { Category } from '@/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Product Categories',
  description:
    'Browse Sugandhini Spices categories: Whole Spices, Ground Spices, Blended Masalas, Everyday Spices, and Special Spice Blends.',
};

export default async function CategoriesPage() {
  const categories = (await serverFetch<Category[]>('/categories', 60)) || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
          Spice Pantry Directory
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-emerald-brand">
          Explore by Category
        </h1>
        <GoldDivider className="my-4" />
        <p className="text-sm text-charcoal-muted">
          Discover farm-direct whole spices, cold-milled ground powders, and heirloom regional masalas.
        </p>
      </div>

      {categories.length === 0 ? (
        <div className="luxury-card p-10 text-center">
          <p className="font-serif text-xl text-emerald-brand">
            Categories will appear once the API server and PostgreSQL seed are running.
          </p>
          <Link href="/shop" className="btn-primary mt-5">
            Visit Shop
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="luxury-card group overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-cream-warm border-b border-gold-brand/25">
                <AssetImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  fit="cover"
                  slotLabel={cat.name}
                  className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-serif text-2xl font-bold text-emerald-brand group-hover:text-gold-muted transition">
                      {cat.name}
                    </h2>
                    {cat._count && (
                      <span className="rounded-full bg-emerald-brand/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-brand">
                        {cat._count.products} Spices
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-charcoal-muted leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-brand">
                  Shop {cat.name} <ArrowRight className="h-4 w-4 text-gold-muted" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
