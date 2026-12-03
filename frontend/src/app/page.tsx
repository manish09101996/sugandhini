import React from 'react';
import { HomeClient } from '@/components/HomeClient';
import { serverFetch } from '@/lib/api';
import type { Banner, Category, CmsContent, Product, Review } from '@/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [categoriesRes, bestsellersRes, featuredRes, bannersRes, reviewsRes, cmsRes] =
    await Promise.all([
      serverFetch<Category[]>('/categories', 0),
      serverFetch<{ items: Product[] }>('/products?bestseller=true&limit=8', 0),
      serverFetch<{ items: Product[] }>('/products?featured=true&limit=8', 0),
      serverFetch<Banner[]>('/cms/banners', 0),
      serverFetch<Review[]>('/reviews/highlights', 0),
      serverFetch<CmsContent[]>('/cms/content', 0),
    ]);

  const cmsMap: Record<string, CmsContent> = {};
  (cmsRes || []).forEach((item) => {
    cmsMap[item.key] = item;
  });

  return (
    <HomeClient
      categories={categoriesRes || []}
      bestsellers={bestsellersRes?.items || []}
      featured={featuredRes?.items || []}
      banners={bannersRes || []}
      reviews={reviewsRes || []}
      cmsMap={cmsMap}
    />
  );
}
