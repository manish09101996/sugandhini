import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { GoldDivider } from '@/components/MotionPrimitives';
import { ProductCard } from '@/components/ProductCard';
import { serverFetch } from '@/lib/api';
import type { Category, Product } from '@/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await serverFetch<Category>(`/categories/${slug}`, 60);
  if (!category) {
    return { title: 'Category Not Found' };
  }
  return {
    title: `${category.name} — Pure Indian Spices`,
    description: category.description || `Shop authentic ${category.name} from Sugandhini Spices.`,
  };
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [category, productsRes] = await Promise.all([
    serverFetch<Category>(`/categories/${slug}`, 60),
    serverFetch<{ items: Product[] }>(`/products?category=${slug}&limit=50`, 60),
  ]);

  if (!category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-emerald-brand">Category Not Found</h1>
        <Link href="/categories" className="btn-primary mt-6">
          Browse All Categories
        </Link>
      </div>
    );
  }

  const products = productsRes?.items || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/categories"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-brand hover:text-gold-muted mb-6"
      >
        <ArrowLeft className="h-4 w-4" /> All Categories
      </Link>

      <div className="text-center max-w-2xl mx-auto mb-12">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
          Sugandhini Spices Collection
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-emerald-brand">
          {category.name}
        </h1>
        <GoldDivider className="my-4" />
        {category.description && (
          <p className="text-sm text-charcoal-muted leading-relaxed">{category.description}</p>
        )}
      </div>

      {products.length === 0 ? (
        <div className="luxury-card p-12 text-center">
          <p className="font-serif text-xl text-emerald-brand">
            No spices currently listed in this category.
          </p>
          <Link href="/shop" className="btn-primary mt-5">
            Explore Full Catalog
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
