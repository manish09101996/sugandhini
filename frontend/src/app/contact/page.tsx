'use client';

import React, { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { GoldDivider } from '@/components/MotionPrimitives';
import { useStore } from '@/context/StoreContext';
import { engagementApi } from '@/lib/api';

export default function ContactPage() {
  const { settings, showToast } = useStore();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await engagementApi.submitContact(form);
      showToast(res.message);
      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err: any) {
      showToast(err.message || 'Could not send message', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">
          We Would Love to Hear From You
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-emerald-brand">
          Contact Sugandhini Spices
        </h1>
        <GoldDivider className="my-4" />
        <p className="text-sm text-charcoal-muted">
          Questions about wholesale orders, bulk gifting, or your delivery? Reach our concierge team below.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-5">
          <div className="luxury-card p-6 space-y-5 bg-emerald-brand text-cream-brand">
            <h2 className="font-serif text-2xl font-bold text-gold-light">Spice House Details</h2>
            <div className="space-y-4 text-sm text-cream-brand/85">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-gold-light shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Registered Address</p>
                  <p>
                    {settings?.businessAddress ||
                      '42 Spice Heritage Lane, Unjha, Gujarat 384170, India'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-gold-light shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Customer Care</p>
                  <p>{settings?.supportPhone || '+91 98765 43210'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-gold-light shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Email</p>
                  <p>{settings?.supportEmail || 'care@sugandhinispices.com'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-gold-light shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Support Hours</p>
                  <p>Monday – Saturday, 9:30 AM – 6:30 PM IST</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="luxury-card p-8">
            <h2 className="font-serif text-2xl font-bold text-emerald-brand mb-5">
              Send Us a Message
            </h2>

            {submitted && (
              <div className="mb-5 rounded-xl border border-emerald-brand/30 bg-emerald-brand/10 px-4 py-3 text-sm font-medium text-emerald-brand">
                Thank you! Your inquiry has been recorded and our team will reply within 24 hours.
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <input
                required
                minLength={2}
                placeholder="Your Full Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-luxury"
              />
              <input
                type="email"
                required
                placeholder="Email Address *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-luxury"
              />
              <input
                placeholder="Phone Number (Optional)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-luxury"
              />
              <input
                required
                minLength={3}
                placeholder="Subject *"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="input-luxury"
              />
              <textarea
                required
                minLength={10}
                rows={5}
                placeholder="How can we help you? *"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="input-luxury sm:col-span-2"
              />
              <div className="sm:col-span-2">
                <button type="submit" disabled={submitting} className="btn-gold">
                  <Send className="h-4 w-4" />
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
