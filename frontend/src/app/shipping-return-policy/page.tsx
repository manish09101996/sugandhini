import type { Metadata } from 'next';
import { CmsPolicyView } from '@/components/CmsPolicyView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shipping & Return Policy',
  description: 'Delivery timelines, shipping rates, and return policy for Sugandhini Spices.',
};

export default function ShippingReturnPolicyPage() {
  return (
    <CmsPolicyView
      cmsKey="shipping_return_policy"
      eyebrow="Delivery & Freshness Guarantee"
      fallbackTitle="Shipping & Return Policy"
      fallbackParagraphs={[
        'Orders are dispatched within 24–48 business hours. Pan-India delivery takes 3–6 business days depending on your pin code. Enjoy complimentary shipping on orders above ₹799.',
        'Because spices are perishable food-grade products, opened packs cannot be returned unless damaged or incorrect upon arrival. Share a photo within 48 hours of delivery for a prompt replacement or refund.',
      ]}
    />
  );
}
