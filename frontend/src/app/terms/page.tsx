import type { Metadata } from 'next';
import { CmsPolicyView } from '@/components/CmsPolicyView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'Terms and Conditions of use for Sugandhini Spices.',
};

export default function TermsPage() {
  return (
    <CmsPolicyView
      cmsKey="terms_and_conditions"
      eyebrow="Legal & Compliance"
      fallbackTitle="Terms & Conditions"
      fallbackParagraphs={[
        'By accessing and placing orders on Sugandhini Spices, you agree to provide accurate contact and delivery details.',
        'All prices are listed in Indian Rupees (INR), with applicable GST calculated transparently at checkout.',
        'Sugandhini Spices reserves the right to update product availability, pricing, and promotional coupon terms at any time.',
      ]}
    />
  );
}
