'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Lock } from 'lucide-react';
import { GoldDivider } from '@/components/MotionPrimitives';
import { useStore } from '@/context/StoreContext';

function LoginForm() {
  const { login, showToast } = useStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(email, password);
      if (redirect) {
        router.push(redirect);
      } else if (user.role === 'ADMIN') {
        router.push('/admin');
      } else {
        router.push('/account');
      }
    } catch (err: any) {
      const msg = err.message || 'Invalid credentials';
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
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-emerald-brand">Welcome Back</h1>
          <GoldDivider className="my-3" />
          <p className="text-xs text-charcoal-muted">
            Sign in to track orders, manage addresses, and access your wishlist.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="input-luxury"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-gold w-full">
            {loading ? 'Signing In...' : 'Sign In'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-charcoal-muted">
          New to Sugandhini Spices?{' '}
          <Link
            href={redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : '/register'}
            className="font-bold text-emerald-brand hover:underline"
          >
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
