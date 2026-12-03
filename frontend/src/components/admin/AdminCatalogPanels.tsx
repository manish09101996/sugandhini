'use client';

import React, { useState } from 'react';
import { Edit3, ImagePlus, Plus, Search, Trash2, X } from 'lucide-react';
import { AssetImage } from '@/components/AssetImage';
import { useStore } from '@/context/StoreContext';
import { categoriesApi, productsApi, uploadApi } from '@/lib/api';
import { formatINR } from '@/lib/format';
import type { Category, Product } from '@/types';

const DEFAULT_WEIGHTS = [
  { weightLabel: '50g', weightGrams: 50 },
  { weightLabel: '100g', weightGrams: 100 },
  { weightLabel: '200g', weightGrams: 200 },
  { weightLabel: '500g', weightGrams: 500 },
  { weightLabel: '1kg', weightGrams: 1000 },
];

export function AdminProductsPanel({
  products,
  categories,
  onReload,
}: {
  products: Product[];
  categories: Category[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const blankForm = () => ({
    name: '',
    slug: '',
    sku: '',
    categoryId: categories[0]?.id || '',
    shortDescription: '',
    fullDescription: '',
    ingredients: '',
    usageInstructions: '',
    storageInstructions: 'Store in an airtight container in a cool, dry place.',
    isFeatured: false,
    isBestseller: false,
    isActive: true,
    images: [] as { url: string; altText: string; isPrimary: boolean }[],
    variants: DEFAULT_WEIGHTS.map((w) => ({
      weightLabel: w.weightLabel,
      weightGrams: w.weightGrams,
      sku: '',
      regularPrice: 150,
      salePrice: 129 as number | null,
      stock: 50,
      isActive: true,
    })),
  });

  const [form, setForm] = useState(blankForm);

  const openCreate = () => {
    setEditingId(null);
    setForm(blankForm());
    setShowForm(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      categoryId: p.categoryId,
      shortDescription: p.shortDescription,
      fullDescription: p.fullDescription,
      ingredients: p.ingredients,
      usageInstructions: p.usageInstructions,
      storageInstructions: p.storageInstructions,
      isFeatured: p.isFeatured,
      isBestseller: p.isBestseller,
      isActive: p.isActive,
      images: p.images.map((i) => ({
        url: i.url,
        altText: i.altText || p.name,
        isPrimary: i.isPrimary,
      })),
      variants: p.variants.map((v) => ({
        weightLabel: v.weightLabel,
        weightGrams: v.weightGrams,
        sku: v.sku,
        regularPrice: Number(v.regularPrice),
        salePrice: v.salePrice ? Number(v.salePrice) : null,
        stock: v.stock,
        isActive: v.isActive,
      })),
    });
    setShowForm(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploaded: { url: string; altText: string; isPrimary: boolean }[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadApi.uploadImage(file);
        uploaded.push({
          url: res.url,
          altText: form.name || file.name,
          isPrimary: form.images.length === 0 && uploaded.length === 0,
        });
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploaded] }));
      showToast(`${uploaded.length} image(s) uploaded`);
    } catch (err: any) {
      showToast(err.message || 'Image upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        variants: form.variants.map((v) => ({
          ...v,
          sku: v.sku || `${form.sku}-${v.weightLabel.toUpperCase()}`,
          regularPrice: Number(v.regularPrice),
          salePrice: v.salePrice ? Number(v.salePrice) : null,
          stock: Number(v.stock),
        })),
      };

      if (editingId) {
        await productsApi.update(editingId, payload);
        showToast('Product updated');
      } else {
        await productsApi.create(payload);
        showToast('Product created');
      }
      setShowForm(false);
      await onReload();
    } catch (err: any) {
      showToast(err.message || 'Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"?`)) return;
    try {
      await productsApi.remove(id);
      showToast('Product deleted', 'info');
      await onReload();
    } catch (err: any) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  const filteredProducts = products.filter(
    (p) =>
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-emerald-brand">
            Products &amp; Catalog ({filteredProducts.length})
          </h2>
          <p className="text-xs text-charcoal-muted">
            Manage spice details, multiple images, weight variants, prices, and stock.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <input
              type="search"
              placeholder="Search name, SKU, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-luxury py-2 pl-9 pr-4 text-xs w-60"
            />
            <Search className="h-3.5 w-3.5 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
          </div>
          <button type="button" onClick={openCreate} className="btn-gold py-2 px-4 text-xs">
            <Plus className="h-4 w-4" /> Add Spice Product
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="luxury-card p-6 space-y-5 bg-white">
          <div className="flex items-center justify-between border-b border-gold-brand/20 pb-3">
            <h3 className="font-serif text-xl font-bold text-emerald-brand">
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)}>
              <X className="h-5 w-5 text-charcoal-muted" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <input
              required
              placeholder="Product Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-luxury"
            />
            <input
              required
              placeholder="Base SKU (e.g. SUG-GMW) *"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="input-luxury"
            />
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="input-luxury"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              placeholder="SEO Slug (auto-generated if blank)"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="input-luxury"
            />
            <div className="sm:col-span-2 flex flex-wrap items-center gap-5">
              <label className="flex items-center gap-2 text-xs font-semibold text-emerald-brand">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                />
                Featured Product
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-emerald-brand">
                <input
                  type="checkbox"
                  checked={form.isBestseller}
                  onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })}
                />
                Bestseller
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-emerald-brand">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Active on Storefront
              </label>
            </div>
          </div>

          <textarea
            required
            rows={2}
            placeholder="Short Description *"
            value={form.shortDescription}
            onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
            className="input-luxury"
          />
          <textarea
            required
            rows={3}
            placeholder="Full Description *"
            value={form.fullDescription}
            onChange={(e) => setForm({ ...form, fullDescription: e.target.value })}
            className="input-luxury"
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <textarea
              required
              rows={2}
              placeholder="Ingredients *"
              value={form.ingredients}
              onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
              className="input-luxury"
            />
            <textarea
              required
              rows={2}
              placeholder="Usage Instructions *"
              value={form.usageInstructions}
              onChange={(e) => setForm({ ...form, usageInstructions: e.target.value })}
              className="input-luxury"
            />
            <textarea
              required
              rows={2}
              placeholder="Storage Instructions *"
              value={form.storageInstructions}
              onChange={(e) => setForm({ ...form, storageInstructions: e.target.value })}
              className="input-luxury"
            />
          </div>

          {/* Product Images */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-emerald-brand">
                Product Images (Cloudinary / Local)
              </label>
              <label className="btn-outline py-1.5 px-3 text-xs cursor-pointer">
                <ImagePlus className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Images'}
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              {form.images.map((img, idx) => (
                <div
                  key={`${img.url}-${idx}`}
                  className="relative h-20 w-20 rounded-xl border border-gold-brand/40 bg-cream-warm p-1"
                >
                  <AssetImage src={img.url} alt={img.altText} fit="contain" className="h-full w-full" />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, images: form.images.filter((_, i) => i !== idx) })
                    }
                    className="absolute -right-2 -top-2 rounded-full bg-red-600 p-0.5 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Weight Variants */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-emerald-brand">
                Weight Variants, Pricing &amp; Stock
              </label>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    variants: [
                      ...form.variants,
                      {
                        weightLabel: '250g',
                        weightGrams: 250,
                        sku: `${form.sku || 'SUG'}-250G`,
                        regularPrice: 300,
                        salePrice: 269,
                        stock: 50,
                        isActive: true,
                      },
                    ],
                  })
                }
                className="text-xs font-semibold text-emerald-brand hover:underline"
              >
                + Add Variant
              </button>
            </div>
            <div className="space-y-2">
              {form.variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                  <input
                    placeholder="Weight (e.g. 100g)"
                    value={v.weightLabel}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx].weightLabel = e.target.value;
                      setForm({ ...form, variants: next });
                    }}
                    className="input-luxury py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Grams"
                    value={v.weightGrams}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx].weightGrams = Number(e.target.value);
                      setForm({ ...form, variants: next });
                    }}
                    className="input-luxury py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Regular ₹"
                    value={v.regularPrice}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx].regularPrice = Number(e.target.value);
                      setForm({ ...form, variants: next });
                    }}
                    className="input-luxury py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Sale ₹"
                    value={v.salePrice ?? ''}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx].salePrice = e.target.value ? Number(e.target.value) : null;
                      setForm({ ...form, variants: next });
                    }}
                    className="input-luxury py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Stock"
                    value={v.stock}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx].stock = Number(e.target.value);
                      setForm({ ...form, variants: next });
                    }}
                    className="input-luxury py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, variants: form.variants.filter((_, i) => i !== idx) })
                    }
                    className="text-xs text-red-600 hover:underline text-left"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-gold py-2">
              {saving ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      )}

      {/* Product Table */}
      <div className="luxury-card overflow-x-auto bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gold-brand/30 bg-cream-warm/70 text-xs uppercase text-emerald-brand">
            <tr>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">SKU</th>
              <th className="p-3.5">100g Price</th>
              <th className="p-3.5">Stock</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold-brand/15">
            {filteredProducts.map((p) => {
              const baseVar = p.variants?.find((v) => v.weightLabel === '100g') || p.variants?.[0];
              const totalStock = (p.variants || []).reduce((s, v) => s + v.stock, 0);
              return (
                <tr key={p.id} className="hover:bg-cream-warm/30">
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg border border-gold-brand/30 bg-cream-warm p-1 shrink-0">
                        <AssetImage src={p.images?.[0]?.url} alt={p.name} fit="contain" className="h-full w-full" />
                      </div>
                      <div>
                        <p className="font-semibold text-emerald-brand">{p.name}</p>
                        <div className="flex gap-1.5 mt-0.5">
                          {p.isBestseller && (
                            <span className="rounded bg-gold-brand/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-brand">
                              Bestseller
                            </span>
                          )}
                          {p.isFeatured && (
                            <span className="rounded bg-emerald-brand/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-brand">
                              Featured
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5 text-xs">{p.category?.name}</td>
                  <td className="p-3.5 text-xs text-charcoal-muted">{p.sku}</td>
                  <td className="p-3.5 font-semibold">
                    {baseVar ? formatINR(baseVar.salePrice ?? baseVar.regularPrice) : '-'}
                  </td>
                  <td className="p-3.5 font-medium">{totalStock}</td>
                  <td className="p-3.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        p.isActive ? 'bg-emerald-brand/10 text-emerald-brand' : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-brand/20 px-2.5 py-1 text-xs font-semibold text-emerald-brand hover:bg-emerald-brand/5"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id, p.name)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCategoriesPanel({
  categories,
  onReload,
}: {
  categories: Category[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadApi.uploadImage(file);
      setImageUrl(res.url);
      showToast('Category image uploaded');
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { name, description, imageUrl: imageUrl || undefined, sortOrder, isActive };
      if (editingId) {
        await categoriesApi.update(editingId, payload);
        showToast('Category updated');
      } else {
        await categoriesApi.create(payload);
        showToast('Category created');
      }
      setName('');
      setDescription('');
      setImageUrl('');
      setSortOrder(0);
      setIsActive(true);
      setEditingId(null);
      await onReload();
    } catch (err: any) {
      showToast(err.message || 'Category save failed', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    try {
      await categoriesApi.remove(id);
      showToast('Category deleted', 'info');
      await onReload();
    } catch (err: any) {
      showToast(err.message || 'Could not delete category', 'error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handleSubmit} className="lg:col-span-4 luxury-card p-6 space-y-4 bg-white h-fit">
        <h3 className="font-serif text-xl font-bold text-emerald-brand">
          {editingId ? 'Edit Category' : 'Add Category'}
        </h3>
        <input
          required
          placeholder="Category Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="input-luxury"
        />
        <textarea
          rows={3}
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="input-luxury"
        />
        <div className="flex gap-2 items-center">
          <input
            placeholder="Image URL (optional)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="input-luxury"
          />
          <label className="btn-outline py-2 px-3 text-xs shrink-0 cursor-pointer">
            <ImagePlus className="h-4 w-4" />
            <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3 items-center">
          <input
            type="number"
            placeholder="Sort Order"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            className="input-luxury"
          />
          <label className="flex items-center gap-2 text-xs font-semibold text-emerald-brand">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Active
          </label>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-gold flex-1 py-2 text-xs">
            {editingId ? 'Update Category' : 'Create Category'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
                setDescription('');
                setImageUrl('');
              }}
              className="btn-outline py-2 px-3 text-xs"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-8 luxury-card overflow-x-auto bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gold-brand/30 bg-cream-warm/70 text-xs uppercase text-emerald-brand">
            <tr>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Slug</th>
              <th className="p-3.5">Products</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold-brand/15">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5 font-semibold text-emerald-brand">{c.name}</td>
                <td className="p-3.5 text-xs text-charcoal-muted">{c.slug}</td>
                <td className="p-3.5">{c._count?.products ?? 0}</td>
                <td className="p-3.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      c.isActive ? 'bg-emerald-brand/10 text-emerald-brand' : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="p-3.5 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(c.id);
                      setName(c.name);
                      setDescription(c.description || '');
                      setImageUrl(c.imageUrl || '');
                      setSortOrder(c.sortOrder);
                      setIsActive(c.isActive);
                    }}
                    className="text-xs font-semibold text-emerald-brand hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="text-xs font-semibold text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminInventoryPanel({
  products,
  onReload,
}: {
  products: Product[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [edits, setEdits] = useState<Record<string, { stock: number; salePrice: number }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const handleSaveProductVariants = async (product: Product) => {
    setSavingId(product.id);
    try {
      const updatedVariants = product.variants.map((v) => {
        const edit = edits[v.id];
        return {
          weightLabel: v.weightLabel,
          weightGrams: v.weightGrams,
          sku: v.sku,
          regularPrice: Number(v.regularPrice),
          salePrice: edit ? Number(edit.salePrice) : v.salePrice ? Number(v.salePrice) : null,
          stock: edit ? Number(edit.stock) : v.stock,
          isActive: v.isActive,
        };
      });
      await productsApi.update(product.id, { variants: updatedVariants });
      showToast(`Updated stock & prices for ${product.name}`);
      await onReload();
    } catch (err: any) {
      showToast(err.message || 'Failed to update inventory', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-serif text-2xl font-bold text-emerald-brand">
          Inventory &amp; Weight Pricing Matrix
        </h2>
        <p className="text-xs text-charcoal-muted">
          Quickly adjust pack stock counts and sale prices across 50g, 100g, 200g, 500g, and 1kg tiers.
        </p>
      </div>

      <div className="space-y-4">
        {products.map((product) => (
          <div key={product.id} className="luxury-card p-5 bg-white space-y-3">
            <div className="flex items-center justify-between border-b border-gold-brand/20 pb-2.5">
              <div>
                <h3 className="font-serif text-lg font-bold text-emerald-brand">{product.name}</h3>
                <p className="text-xs text-charcoal-muted">SKU: {product.sku}</p>
              </div>
              <button
                type="button"
                disabled={savingId === product.id}
                onClick={() => handleSaveProductVariants(product)}
                className="btn-primary py-1.5 px-4 text-xs"
              >
                {savingId === product.id ? 'Saving...' : 'Save Stock & Prices'}
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {product.variants.map((v) => {
                const current = edits[v.id] || {
                  stock: v.stock,
                  salePrice: Number(v.salePrice ?? v.regularPrice),
                };
                return (
                  <div
                    key={v.id}
                    className="rounded-xl border border-gold-brand/25 bg-cream-warm/40 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-emerald-brand">{v.weightLabel}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          current.stock <= 15
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-brand/10 text-emerald-brand'
                        }`}
                      >
                        {current.stock} left
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <label className="block text-[10px] text-charcoal-muted">Sale ₹</label>
                        <input
                          type="number"
                          value={current.salePrice}
                          onChange={(e) =>
                            setEdits({
                              ...edits,
                              [v.id]: { ...current, salePrice: Number(e.target.value) },
                            })
                          }
                          className="input-luxury py-1 px-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-charcoal-muted">Stock</label>
                        <input
                          type="number"
                          value={current.stock}
                          onChange={(e) =>
                            setEdits({
                              ...edits,
                              [v.id]: { ...current, stock: Number(e.target.value) },
                            })
                          }
                          className="input-luxury py-1 px-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
