import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/AppShell';
import { StoreProvider } from '@/context/StoreContext';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Sugandhini Spices | Pure Flavours, Naturally Yours.',
    template: '%s | Sugandhini Spices',
  },
  description:
    'Discover the true taste of India with Sugandhini Spices. Single-origin whole spices, cold-ground powders, and heirloom blended masalas with zero artificial colours.',
  keywords: [
    'Sugandhini Spices',
    'Indian Spices',
    'Whole Garam Masala',
    'Coriander Seeds',
    'Pure Spices Online India',
    'Single Origin Indian Spices',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'Sugandhini Spices',
    title: 'Sugandhini Spices — Discover the True Taste of India',
    description: 'Pure Flavours, Naturally Yours. Shop authentic single-origin Indian spices.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Sugandhini Spices',
    slogan: 'Pure Flavours, Naturally Yours.',
    url: SITE_URL,
    logo: `${SITE_URL}/images/brand/logo.png`,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-98765-43210',
      contactType: 'customer service',
      areaServed: 'IN',
    },
  };

  return (
    <html lang="en" className={`${cormorant.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen flex flex-col font-sans antialiased bg-cream-brand text-charcoal-brand">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
