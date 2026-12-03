'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, UserPlus } from 'lucide-react';
import { GoldDivider } from '@/components/MotionPrimitives';
import { useStore } from '@/context/StoreContext';

function RegisterForm() {
  const { register, showToast } = useStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register({ name, email, phone: phone || undefined, password });
      router.push(redirect);
    } catch (err: any) {
      const msg = err.message || 'Registration failed';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="luxury-card p-8">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-brand text-gold-light">
            <UserPlus className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-emerald-brand">Create Account</h1>
          <GoldDivider className="my-3" />
          <p className="text-xs text-charcoal-muted">
            Join Sugandhini Spices for faster checkout, saved addresses, and order tracking.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-emerald-brand mb-1">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="input-luxury"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-emerald-brand mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-luxury"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-emerald-brand mb-1">
              Mobile Number (Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="input-luxury"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-emerald-brand mb-1">
              Password (min 8 chars, include letter &amp; number)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="input-luxury"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-gold w-full">
            {loading ? 'Creating Account...' : 'Create Account'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-charcoal-muted">
          Already have an account?{' '}
          <Link
            href={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login'}
            className="font-bold text-emerald-brand hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center">Loading...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
