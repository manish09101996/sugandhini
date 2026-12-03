import type { MetadataRoute } from 'next';
import { serverFetch } from '@/lib/api';
import type { Category, Product } from '@/types';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    '',
    '/shop',
    '/categories',
    '/about',
    '/contact',
    '/faq',
    '/privacy-policy',
    '/terms',
    '/shipping-return-policy',
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : 0.8,
  }));

  const [categories, productsRes] = await Promise.all([
    serverFetch<Category[]>('/categories', 300),
    serverFetch<{ items: Product[] }>('/products?limit=100', 300),
  ]);

  const categoryRoutes = (categories || []).map((c) => ({
    url: `${SITE_URL}/categories/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  const productRoutes = (productsRes?.items || []).map((p) => ({
    url: `${SITE_URL}/products/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 0.9,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
