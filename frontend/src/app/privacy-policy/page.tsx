import type { Metadata } from 'next';
import { CmsPolicyView } from '@/components/CmsPolicyView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for Sugandhini Spices online store.',
};

export default function PrivacyPolicyPage() {
  return (
    <CmsPolicyView
      cmsKey="privacy_policy"
      eyebrow="Legal & Trust"
      fallbackTitle="Privacy Policy"
      fallbackParagraphs={[
        'Sugandhini Spices respects your privacy and protects your personal data. We collect only the information required to process your spice orders, arrange deliveries, provide customer support, and send updates if you opt in.',
        'All online payments are securely processed via Razorpay over encrypted TLS connections. We never store raw credit/debit card numbers or UPI PINs on our servers.',
        'For privacy requests or data deletion inquiries, please email care@sugandhinispices.com.',
      ]}
    />
  );
}
