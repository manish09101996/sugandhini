'use client';

import React, { useState } from 'react';
import { CreditCard, Eye, EyeOff, ImagePlus, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { cmsApi, uploadApi } from '@/lib/api';
import type { Banner, CmsContent, StoreSettings } from '@/types';

export function AdminBannersCmsPanel({
  banners,
  contents,
  onReload,
}: {
  banners: Banner[];
  contents: CmsContent[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [bannerForm, setBannerForm] = useState({
    title: '',
    subtitle: '',
    ctaText: 'Shop Now',
    ctaLink: '/shop',
    imageUrl: '/images/banners/hero-spices.jpg',
    position: 'HERO' as 'HERO' | 'PROMO' | 'CATEGORY',
  });
  const [selectedKey, setSelectedKey] = useState(contents[0]?.key || 'our_story');
  const currentContent = contents.find((c) => c.key === selectedKey);
  const [cmsTitle, setCmsTitle] = useState(currentContent?.title || '');
  const [cmsBody, setCmsBody] = useState(currentContent?.content || '');

  const handleSelectCms = (key: string) => {
    setSelectedKey(key);
    const found = contents.find((c) => c.key === key);
    setCmsTitle(found?.title || '');
    setCmsBody(found?.content || '');
  };

  const handleUploadBannerImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadApi.uploadImage(file);
      setBannerForm((prev) => ({ ...prev, imageUrl: res.url }));
      showToast('Banner image uploaded');
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await cmsApi.createBanner(bannerForm);
    showToast('Banner created');
    setBannerForm({
      title: '',
      subtitle: '',
      ctaText: 'Shop Now',
      ctaLink: '/shop',
      imageUrl: '/images/banners/hero-spices.jpg',
      position: 'HERO',
    });
    await onReload();
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    await cmsApi.upsertContent(selectedKey, {
      title: cmsTitle,
      content: cmsBody,
      metadataJson: currentContent?.metadataJson,
    });
    showToast(`Updated "${selectedKey}" content`);
    await onReload();
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreateBanner} className="lg:col-span-5 luxury-card p-6 space-y-3 bg-white">
          <h3 className="font-serif text-xl font-bold text-emerald-brand">Add Homepage Banner</h3>
          <input
            required
            placeholder="Headline *"
            value={bannerForm.title}
            onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
            className="input-luxury"
          />
          <input
            placeholder="Subtitle / Tagline"
            value={bannerForm.subtitle}
            onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
            className="input-luxury"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="CTA Button Text"
              value={bannerForm.ctaText}
              onChange={(e) => setBannerForm({ ...bannerForm, ctaText: e.target.value })}
              className="input-luxury"
            />
            <input
              placeholder="CTA Link (/shop)"
              value={bannerForm.ctaLink}
              onChange={(e) => setBannerForm({ ...bannerForm, ctaLink: e.target.value })}
              className="input-luxury"
            />
          </div>
          <select
            value={bannerForm.position}
            onChange={(e) => setBannerForm({ ...bannerForm, position: e.target.value as any })}
            className="input-luxury"
          >
            <option value="HERO">HERO Banner</option>
            <option value="PROMO">PROMO Section Banner</option>
          </select>
          <div className="flex gap-2 items-center">
            <input
              required
              placeholder="Banner Image URL"
              value={bannerForm.imageUrl}
              onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
              className="input-luxury"
            />
            <label className="btn-outline py-2 px-3 text-xs shrink-0 cursor-pointer">
              <ImagePlus className="h-4 w-4" />
              <input type="file" accept="image/*" onChange={handleUploadBannerImage} className="hidden" />
            </label>
          </div>
          <button type="submit" className="btn-gold w-full py-2 text-xs">
            Publish Banner
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {banners.map((b) => (
            <div key={b.id} className="luxury-card p-4 bg-white flex items-center justify-between gap-4">
              <div>
                <span className="rounded-full bg-emerald-brand/10 px-2 py-0.5 text-[10px] font-bold text-emerald-brand">
                  {b.position}
                </span>
                <h4 className="font-serif text-lg font-bold text-emerald-brand mt-1">{b.title}</h4>
                <p className="text-xs text-charcoal-muted">{b.subtitle}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await cmsApi.updateBanner(b.id, { isActive: !b.isActive });
                    showToast('Banner visibility updated');
                    await onReload();
                  }}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    b.isActive ? 'bg-emerald-brand text-gold-light' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {b.isActive ? 'Active' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await cmsApi.deleteBanner(b.id);
                    showToast('Banner deleted', 'info');
                    await onReload();
                  }}
                  className="text-red-700 hover:bg-red-50 p-2 rounded-lg"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSaveCms} className="luxury-card p-6 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl font-bold text-emerald-brand">
            Website Content &amp; Policy Editor
          </h3>
          <select
            value={selectedKey}
            onChange={(e) => handleSelectCms(e.target.value)}
            className="input-luxury w-auto text-xs font-semibold"
          >
            {contents.map((c) => (
              <option key={c.key} value={c.key}>
                {c.key}
              </option>
            ))}
          </select>
        </div>
        <input
          required
          value={cmsTitle}
          onChange={(e) => setCmsTitle(e.target.value)}
          placeholder="Section Title"
          className="input-luxury"
        />
        <textarea
          required
          rows={5}
          value={cmsBody}
          onChange={(e) => setCmsBody(e.target.value)}
          placeholder="Section Content"
          className="input-luxury"
        />
        <button type="submit" className="btn-primary py-2 px-5 text-xs">
          Save Content Block
        </button>
      </form>
    </div>
  );
}

export function AdminSettingsPanel({
  settings,
  onReload,
}: {
  settings: StoreSettings;
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [showKeySecret, setShowKeySecret] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [form, setForm] = useState({
    storeName: settings.storeName,
    tagline: settings.tagline,
    announcementText: settings.announcementText,
    announcementActive: settings.announcementActive,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
    businessAddress: settings.businessAddress,
    gstNumber: settings.gstNumber,
    taxRatePercent: Number(settings.taxRatePercent),
    shippingFlatRate: Number(settings.shippingFlatRate),
    freeShippingThreshold: Number(settings.freeShippingThreshold),
    codEnabled: settings.codEnabled,
    codFee: Number(settings.codFee),
    razorpayEnabled: settings.razorpayEnabled ?? true,
    razorpayKeyId: settings.razorpayKeyId || '',
    razorpayKeySecret: '',
    razorpayWebhookSecret: '',
    instagramUrl: settings.instagramUrl || '',
    facebookUrl: settings.facebookUrl || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await cmsApi.updateSettings(form);
      setForm((prev) => ({ ...prev, razorpayKeySecret: '', razorpayWebhookSecret: '' }));
      showToast('Store settings & Razorpay API configuration saved');
      await onReload();
    } catch (err: any) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Razorpay Payment Gateway Card */}
      <div className="luxury-card p-6 bg-white space-y-5 border-gold-brand/50">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gold-brand/25 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-brand text-gold-light">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl font-bold text-emerald-brand">
                Razorpay Payment Gateway Keys
              </h2>
              <p className="text-xs text-charcoal-muted">
                Enter your Test or Live Razorpay API keys for UPI, Credit/Debit Cards &amp; Net Banking.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              settings.razorpayConfigured
                ? 'bg-emerald-brand/10 text-emerald-brand'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {settings.razorpayConfigured ? 'Razorpay Configured' : 'Keys Not Configured'}
          </span>
        </div>

        <label className="flex items-center gap-2 text-sm font-semibold text-emerald-brand cursor-pointer">
          <input
            type="checkbox"
            checked={form.razorpayEnabled}
            onChange={(e) => setForm({ ...form, razorpayEnabled: e.target.checked })}
          />
          Enable Razorpay Online Payments at Checkout
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-emerald-brand mb-1">
              Razorpay Key ID
            </label>
            <div className="relative">
              <input
                placeholder="rzp_test_xxxxxxxx or rzp_live_xxxxxxxx"
                value={form.razorpayKeyId}
                onChange={(e) => setForm({ ...form, razorpayKeyId: e.target.value })}
                className="input-luxury pl-9"
              />
              <KeyRound className="h-4 w-4 text-gold-muted absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-emerald-brand mb-1">
              Razorpay Key Secret{' '}
              {settings.hasRazorpaySecret && (
                <span className="text-emerald-soft font-bold">
                  (Saved: {settings.razorpaySecretHint})
                </span>
              )}
            </label>
            <div className="relative">
              <input
                type={showKeySecret ? 'text' : 'password'}
                placeholder={
                  settings.hasRazorpaySecret
                    ? 'Leave blank to keep existing secret'
                    : 'Enter Razorpay Key Secret'
                }
                value={form.razorpayKeySecret}
                onChange={(e) => setForm({ ...form, razorpayKeySecret: e.target.value })}
                className="input-luxury pr-10"
              />
              <button
                type="button"
                onClick={() => setShowKeySecret(!showKeySecret)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-muted hover:text-emerald-brand"
                aria-label="Toggle Key Secret visibility"
              >
                {showKeySecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-emerald-brand mb-1">
              Razorpay Webhook Secret{' '}
              {settings.hasWebhookSecret && (
                <span className="text-emerald-soft font-bold">
                  (Saved: {settings.webhookSecretHint})
                </span>
              )}
            </label>
            <div className="relative">
              <input
                type={showWebhookSecret ? 'text' : 'password'}
                placeholder={
                  settings.hasWebhookSecret
                    ? 'Leave blank to keep existing secret'
                    : 'Optional webhook secret'
                }
                value={form.razorpayWebhookSecret}
                onChange={(e) => setForm({ ...form, razorpayWebhookSecret: e.target.value })}
                className="input-luxury pr-10"
              />
              <button
                type="button"
                onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-muted hover:text-emerald-brand"
                aria-label="Toggle Webhook Secret visibility"
              >
                {showWebhookSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Shipping, Tax & General Store Settings */}
      <div className="luxury-card p-6 bg-white space-y-5">
        <h2 className="font-serif text-2xl font-bold text-emerald-brand">
          Shipping, Tax (GST) &amp; Store Configuration
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">Store Name</label>
          <input
            value={form.storeName}
            onChange={(e) => setForm({ ...form, storeName: e.target.value })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">Tagline</label>
          <input
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">GSTIN Number</label>
          <input
            value={form.gstNumber}
            onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">
            GST Tax Rate (%)
          </label>
          <input
            type="number"
            step="0.1"
            value={form.taxRatePercent}
            onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">
            Flat Shipping Rate (₹)
          </label>
          <input
            type="number"
            value={form.shippingFlatRate}
            onChange={(e) => setForm({ ...form, shippingFlatRate: Number(e.target.value) })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">
            Free Shipping Threshold (₹)
          </label>
          <input
            type="number"
            value={form.freeShippingThreshold}
            onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">
            Cash on Delivery Fee (₹)
          </label>
          <input
            type="number"
            value={form.codFee}
            onChange={(e) => setForm({ ...form, codFee: Number(e.target.value) })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">Support Email</label>
          <input
            value={form.supportEmail}
            onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">Support Phone</label>
          <input
            value={form.supportPhone}
            onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
            className="input-luxury"
          />
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-semibold text-emerald-brand mb-1">
            Business Address
          </label>
          <input
            value={form.businessAddress}
            onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">Instagram URL</label>
          <input
            value={form.instagramUrl}
            onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-brand mb-1">Facebook URL</label>
          <input
            value={form.facebookUrl}
            onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
            className="input-luxury"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-emerald-brand mb-1">
          Top Announcement Bar Text
        </label>
        <input
          value={form.announcementText}
          onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
          className="input-luxury"
        />
      </div>

      <div className="flex flex-wrap gap-6 text-sm font-medium text-emerald-brand">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.announcementActive}
            onChange={(e) => setForm({ ...form, announcementActive: e.target.checked })}
          />
          Show Announcement Bar
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.codEnabled}
            onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
          />
          Enable Cash on Delivery (COD)
        </label>
      </div>

      <button type="submit" disabled={saving} className="btn-gold">
        {saving ? 'Saving Settings...' : 'Save All Store & Payment Settings'}
      </button>
      </div>
    </form>
  );
}
