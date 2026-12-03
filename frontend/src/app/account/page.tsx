'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, LogOut, MapPin, Package, Plus, ShieldCheck, Trash2, User } from 'lucide-react';
import { GoldDivider } from '@/components/MotionPrimitives';
import { useStore } from '@/context/StoreContext';
import { usersApi } from '@/lib/api';
import type { Address } from '@/types';

export default function AccountPage() {
  const { user, authLoading, logout, refreshUser, showToast } = useStore();
  const router = useRouter();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login?redirect=/account');
      return;
    }
    if (user) {
      usersApi
        .getProfile()
        .then((p) => {
          setName(p.name);
          setPhone(p.phone || '');
          setAddresses(p.addresses || []);
        })
        .catch(() => {});
    }
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center font-serif text-xl text-emerald-brand">
        Loading Account...
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await usersApi.updateProfile({ name, phone });
      await refreshUser();
      showToast('Profile updated');
    } catch (err: any) {
      showToast(err.message || 'Update failed', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await usersApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated successfully');
    } catch (err: any) {
      showToast(err.message || 'Password update failed', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await usersApi.createAddress(addrForm);
      const refreshed = await usersApi.getAddresses();
      setAddresses(refreshed.length ? refreshed : [created]);
      setShowAddressForm(false);
      setAddrForm({
        label: 'Home',
        fullName: '',
        phone: '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        isDefault: false,
      });
      showToast('Delivery address saved');
    } catch (err: any) {
      showToast(err.message || 'Could not save address', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await usersApi.deleteAddress(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address removed', 'info');
    } catch (err: any) {
      showToast(err.message || 'Could not delete address', 'error');
    }
  };

  const handleSetDefault = async (addr: Address) => {
    try {
      await usersApi.updateAddress(addr.id, { ...addr, isDefault: true });
      const refreshed = await usersApi.getAddresses();
      setAddresses(refreshed);
      showToast('Default delivery address updated');
    } catch (err: any) {
      showToast(err.message || 'Could not update default', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gold-brand/30 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
            Customer Dashboard
          </p>
          <h1 className="mt-1 font-serif text-4xl font-bold text-emerald-brand">
            Namaste, {user.name}
          </h1>
          <p className="text-xs text-charcoal-muted mt-1">{user.email}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/orders" className="btn-outline py-2 px-4 text-xs">
            <Package className="h-4 w-4" /> My Orders
          </Link>
          <Link href="/wishlist" className="btn-outline py-2 px-4 text-xs">
            <Heart className="h-4 w-4" /> Wishlist
          </Link>
          {user.role === 'ADMIN' && (
            <Link href="/admin" className="btn-gold py-2 px-4 text-xs">
              <ShieldCheck className="h-4 w-4" /> Admin Panel
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/');
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Profile & Password */}
        <div className="lg:col-span-5 space-y-6">
          <div className="luxury-card p-6">
            <h2 className="font-serif text-2xl font-bold text-emerald-brand flex items-center gap-2 mb-4">
              <User className="h-5 w-5 text-gold-muted" /> Personal Details
            </h2>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-emerald-brand mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-brand mb-1">
                  Mobile Number
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="input-luxury"
                />
              </div>
              <button type="submit" disabled={savingProfile} className="btn-primary w-full">
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </div>

          <div className="luxury-card p-6">
            <h2 className="font-serif text-2xl font-bold text-emerald-brand mb-4">
              Change Password
            </h2>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <input
                type="password"
                required
                placeholder="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-luxury"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="New Password (min 8 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-luxury"
              />
              <button type="submit" disabled={savingPassword} className="btn-outline w-full">
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>

        {/* Saved Addresses */}
        <div className="lg:col-span-7">
          <div className="luxury-card p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif text-2xl font-bold text-emerald-brand flex items-center gap-2">
                <MapPin className="h-5 w-5 text-gold-muted" /> Saved Delivery Addresses
              </h2>
              <button
                type="button"
                onClick={() => setShowAddressForm(!showAddressForm)}
                className="btn-primary py-2 px-4 text-xs"
              >
                <Plus className="h-4 w-4" /> Add Address
              </button>
            </div>
            <GoldDivider className="mb-5" />

            {showAddressForm && (
              <form
                onSubmit={handleAddAddress}
                className="mb-6 rounded-2xl border border-gold-brand/40 bg-cream-warm/50 p-5 grid gap-3 sm:grid-cols-2"
              >
                <input
                  required
                  placeholder="Label (Home, Office)"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  className="input-luxury"
                />
                <input
                  required
                  placeholder="Recipient Name"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  className="input-luxury"
                />
                <input
                  required
                  placeholder="Phone Number"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="input-luxury"
                />
                <input
                  required
                  placeholder="PIN Code"
                  value={addrForm.postalCode}
                  onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                  className="input-luxury"
                />
                <input
                  required
                  placeholder="Street / House / Flat *"
                  value={addrForm.line1}
                  onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                  className="input-luxury sm:col-span-2"
                />
                <input
                  placeholder="Landmark (Optional)"
                  value={addrForm.line2}
                  onChange={(e) => setAddrForm({ ...addrForm, line2: e.target.value })}
                  className="input-luxury sm:col-span-2"
                />
                <input
                  required
                  placeholder="City"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  className="input-luxury"
                />
                <input
                  required
                  placeholder="State"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                  className="input-luxury"
                />
                <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-emerald-brand">
                  <input
                    type="checkbox"
                    checked={addrForm.isDefault}
                    onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                  />
                  Set as default delivery address
                </label>
                <div className="sm:col-span-2 flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(false)}
                    className="btn-outline py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-gold py-2 px-5 text-xs">
                    Save Address
                  </button>
                </div>
              </form>
            )}

            {addresses.length === 0 ? (
              <p className="text-sm text-charcoal-muted py-6 text-center">
                No saved addresses yet. Add an address for faster checkout.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={`rounded-2xl border p-4 ${
                      addr.isDefault
                        ? 'border-gold-brand bg-cream-warm/60'
                        : 'border-emerald-brand/20 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="rounded-full bg-emerald-brand px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-light">
                        {addr.label}
                      </span>
                      <div className="flex items-center gap-2">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(addr)}
                            className="text-[11px] font-semibold text-emerald-brand hover:underline"
                          >
                            Make Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="text-red-600 hover:text-red-800"
                          aria-label="Delete address"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="font-bold text-sm text-emerald-brand">{addr.fullName}</p>
                    <p className="text-xs text-charcoal-muted mt-1 leading-relaxed">
                      {addr.line1}
                      {addr.line2 ? `, ${addr.line2}` : ''}
                      <br />
                      {addr.city}, {addr.state} — {addr.postalCode}
                    </p>
                    <p className="text-xs text-charcoal-muted mt-1">Mobile: {addr.phone}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
