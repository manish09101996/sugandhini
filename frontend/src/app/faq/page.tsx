'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { GoldDivider } from '@/components/MotionPrimitives';
import { cmsApi } from '@/lib/api';

const DEFAULT_FAQS = [
  {
    q: 'Are Sugandhini Spices 100% natural without added colours or preservatives?',
    a: 'Yes. All our whole spices, ground powders, and blended masalas contain zero artificial dyes, fillers, or synthetic preservatives.',
  },
  {
    q: 'What weight options are available?',
    a: 'Most spices are available in 50g, 100g, 200g, 500g, and 1kg packs so you can choose trial sizes or family pantry packs.',
  },
  {
    q: 'How long do Sugandhini Spices stay fresh?',
    a: 'Whole spices retain peak aroma for 12–18 months and ground blends for 9–12 months when stored in airtight jars away from sunlight and moisture.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept UPI (GPay, PhonePe, Paytm), Credit & Debit Cards, Net Banking via Razorpay, as well as Cash on Delivery across serviceable Indian pin codes.',
  },
  {
    q: 'How can I download my GST invoice?',
    a: 'Visit My Orders in your account dashboard, click Track & Invoice on any order, and select Download / Print GST Invoice.',
  },
];

export default function FaqPage() {
  const [faqs, setFaqs] = useState(DEFAULT_FAQS);
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    cmsApi
      .getContentByKey('faq')
      .then((res) => {
        if (Array.isArray(res?.metadataJson?.items) && res.metadataJson.items.length > 0) {
          setFaqs(res.metadataJson.items);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-muted">Help Centre</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-emerald-brand">
          Frequently Asked Questions
        </h1>
        <GoldDivider className="my-4" />
      </div>

      <div className="space-y-4">
        {faqs.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="luxury-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 p-5 text-left"
              >
                <span className="font-serif text-xl font-bold text-emerald-brand">{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-gold-muted transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-gold-brand/20 px-5 py-4 text-sm leading-relaxed text-charcoal-muted">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
