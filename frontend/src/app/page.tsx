import React from 'react';
import { HomeClient } from '@/components/HomeClient';
import { serverFetch } from '@/lib/api';
import type { Banner, Category, CmsContent, Product, Review } from '@/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [categoriesRes, bestsellersRes, featuredRes, bannersRes, reviewsRes, cmsRes] =
    await Promise.all([
      serverFetch<Category[]>('/categories', 60),
      serverFetch<{ items: Product[] }>('/products?bestseller=true&limit=8', 60),
      serverFetch<{ items: Product[] }>('/products?featured=true&limit=8', 60),
      serverFetch<Banner[]>('/cms/banners', 60),
      serverFetch<Review[]>('/reviews/highlights', 60),
      serverFetch<CmsContent[]>('/cms/content', 60),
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
