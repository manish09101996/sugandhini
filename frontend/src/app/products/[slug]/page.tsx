import type { Metadata } from 'next';
import Link from 'next/link';
import { ProductDetailClient } from '@/components/ProductDetailClient';
import { serverFetch } from '@/lib/api';
import { getEffectivePrice } from '@/lib/format';
import type { Product } from '@/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await serverFetch<Product>(`/products/${slug}`, 60);
  if (!product) {
    return { title: 'Product Not Found' };
  }
  return {
    title: product.metaTitle || product.name,
    description: product.metaDescription || product.shortDescription,
    openGraph: {
      title: product.metaTitle || `${product.name} | Sugandhini Spices`,
      description: product.metaDescription || product.shortDescription,
      images: product.images?.[0]?.url ? [product.images[0].url] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await serverFetch<Product>(`/products/${slug}`, 60);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-emerald-brand">Spice Not Found</h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          The product you requested may have been moved or is unavailable.
        </p>
        <Link href="/shop" className="btn-primary mt-6">
          Return to Shop
        </Link>
      </div>
    );
  }

  const defaultVariant =
    product.variants?.find((v) => v.weightLabel === '100g') || product.variants?.[0];
  const price = defaultVariant ? getEffectivePrice(defaultVariant) : 0;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription,
    sku: product.sku,
    brand: {
      '@type': 'Brand',
      name: 'Sugandhini Spices',
    },
    image: product.images?.map((i) => i.url) || [],
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price,
      availability:
        defaultVariant && defaultVariant.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: product.averageRating,
            reviewCount: product.reviewCount,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ProductDetailClient product={product} />
    </>
  );
}
