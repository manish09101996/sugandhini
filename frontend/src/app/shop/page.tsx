'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { GoldDivider } from '@/components/MotionPrimitives';
import { ProductCard } from '@/components/ProductCard';
import { categoriesApi, productsApi } from '@/lib/api';
import type { Category, Product } from '@/types';

const WEIGHT_OPTIONS = ['50g', '100g', '200g', '500g', '1kg'];

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [weight, setWeight] = useState(searchParams.get('weight') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [featured, setFeatured] = useState(searchParams.get('featured') === 'true');
  const [bestseller, setBestseller] = useState(searchParams.get('bestseller') === 'true');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setQ(searchParams.get('q') || '');
    setCategory(searchParams.get('category') || '');
    setWeight(searchParams.get('weight') || '');
    setSort(searchParams.get('sort') || 'featured');
    setFeatured(searchParams.get('featured') === 'true');
    setBestseller(searchParams.get('bestseller') === 'true');
    setPage(Number(searchParams.get('page') || 1));
  }, [searchParams]);

  useEffect(() => {
    categoriesApi
      .list()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    productsApi
      .list({
        q: q || undefined,
        category: category || undefined,
        weight: weight || undefined,
        sort: sort || undefined,
        featured: featured ? 'true' : undefined,
        bestseller: bestseller ? 'true' : undefined,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setMeta(res.meta);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Could not load spices');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, category, weight, sort, featured, bestseller, page]);

  const applyFilterUrl = (overrides: Record<string, string | number | boolean | undefined>) => {
    const next = {
      q,
      category,
      weight,
      sort,
      featured,
      bestseller,
      page: 1,
      ...overrides,
    };
    const qs = new URLSearchParams();
    if (next.q) qs.set('q', String(next.q));
    if (next.category) qs.set('category', String(next.category));
    if (next.weight) qs.set('weight', String(next.weight));
    if (next.sort && next.sort !== 'featured') qs.set('sort', String(next.sort));
    if (next.featured) qs.set('featured', 'true');
    if (next.bestseller) qs.set('bestseller', 'true');
    if (Number(next.page) > 1) qs.set('page', String(next.page));
    router.push(`/shop${qs.toString() ? `?${qs.toString()}` : ''}`);
  };

  const resetFilters = () => {
    setQ('');
    router.push('/shop');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
          Sugandhini Collection
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-emerald-brand">
          Shop Pure Indian Spices
        </h1>
        <GoldDivider className="my-4" />
        <p className="text-sm text-charcoal-muted">
          Select your preferred pack size (50g to 1kg) across single-origin whole spices, cold-milled powders, and heirloom blends.
        </p>
      </div>

      {/* Top Controls Bar */}
      <div className="luxury-card p-4 mb-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilterUrl({ q });
          }}
          className="relative flex-1 max-w-md"
        >
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Garam Masala, Coriander Seeds, Turmeric..."
            className="input-luxury pr-10"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-brand"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            className="lg:hidden btn-outline py-2 px-4 text-xs"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>

          <select
            value={sort}
            onChange={(e) => applyFilterUrl({ sort: e.target.value })}
            aria-label="Sort products"
            className="input-luxury w-auto py-2 text-xs font-semibold"
          >
            <option value="featured">Sort: Featured</option>
            <option value="bestseller">Sort: Best Selling</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Arrivals</option>
          </select>

          <span className="text-xs font-medium text-charcoal-muted">
            {meta.total} {meta.total === 1 ? 'spice' : 'spices'}
          </span>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 space-y-6 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="luxury-card p-5 space-y-6">
            <div className="flex items-center justify-between border-b border-gold-brand/20 pb-3">
              <span className="inline-flex items-center gap-2 font-serif text-lg font-bold text-emerald-brand">
                <Filter className="h-4 w-4 text-gold-muted" /> Refine Selection
              </span>
              {(category || weight || q || featured || bestseller) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-red-700 hover:underline inline-flex items-center gap-1"
                >
                  <X className="h-3 w-3" /> Reset
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-brand mb-3">
                Category
              </h3>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => applyFilterUrl({ category: '' })}
                  className={`block w-full text-left rounded-lg px-3 py-1.5 text-sm transition ${
                    !category
                      ? 'bg-emerald-brand text-gold-light font-semibold'
                      : 'text-charcoal-brand hover:bg-emerald-brand/5'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => applyFilterUrl({ category: c.slug })}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm transition ${
                      category === c.slug
                        ? 'bg-emerald-brand text-gold-light font-semibold'
                        : 'text-charcoal-brand hover:bg-emerald-brand/5'
                    }`}
                  >
                    <span>{c.name}</span>
                    {c._count && (
                      <span className="text-xs opacity-75">{c._count.products}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Pack Weight Filter */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-brand mb-3">
                Pack Weight
              </h3>
              <div className="flex flex-wrap gap-2">
                {WEIGHT_OPTIONS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => applyFilterUrl({ weight: weight === w ? '' : w })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      weight === w
                        ? 'bg-emerald-brand text-gold-light'
                        : 'border border-emerald-brand/20 bg-white text-emerald-brand hover:border-gold-brand'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Toggles */}
            <div className="space-y-2 pt-2 border-t border-gold-brand/20">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={bestseller}
                  onChange={(e) => applyFilterUrl({ bestseller: e.target.checked })}
                  className="rounded border-emerald-brand text-emerald-brand focus:ring-gold-brand"
                />
                Bestsellers Only
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => applyFilterUrl({ featured: e.target.checked })}
                  className="rounded border-emerald-brand text-emerald-brand focus:ring-gold-brand"
                />
                Featured Harvest
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="luxury-card h-96 animate-pulse bg-cream-warm/50 p-4"
                />
              ))}
            </div>
          ) : error ? (
            <div className="luxury-card p-10 text-center">
              <p className="font-serif text-xl text-red-700">{error}</p>
              <button onClick={() => window.location.reload()} className="btn-primary mt-4">
                Retry
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="luxury-card p-12 text-center">
              <h2 className="font-serif text-2xl font-bold text-emerald-brand">
                No spices matched your filter
              </h2>
              <p className="mt-2 text-sm text-charcoal-muted">
                Try clearing filters or searching for Garam Masala or Coriander Seeds.
              </p>
              <button onClick={resetFilters} className="btn-primary mt-6">
                View All Spices
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {meta.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: meta.totalPages }).map((_, idx) => {
                    const p = idx + 1;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => applyFilterUrl({ page: p })}
                        className={`h-9 w-9 rounded-full text-xs font-bold transition ${
                          p === meta.page
                            ? 'bg-emerald-brand text-gold-light'
                            : 'border border-gold-brand/40 bg-white text-emerald-brand hover:border-gold-brand'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center font-serif text-xl text-emerald-brand">
          Loading Sugandhini Spice Collection...
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
