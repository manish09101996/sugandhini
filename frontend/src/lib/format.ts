export function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/uploads/')) {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
    if (apiBase.startsWith('http')) {
      const origin = apiBase.replace(/\/api\/v1\/?$/, '');
      return `${origin}${url}`;
    }
    if (typeof window !== 'undefined' && window.location.hostname === 'localhost' && window.location.port === '3000') {
      return `http://localhost:4000${url}`;
    }
    return url;
  }
  return url;
}

export function getEffectivePrice(variant: {
  regularPrice: number | string;
  salePrice?: number | string | null;
}): number {
  if (variant.salePrice !== null && variant.salePrice !== undefined && Number(variant.salePrice) > 0) {
    return Number(variant.salePrice);
  }
  return Number(variant.regularPrice);
}

export function getDiscountPercent(regularPrice: number | string, salePrice?: number | string | null): number {
  const reg = Number(regularPrice);
  const sale = salePrice ? Number(salePrice) : 0;
  if (!sale || sale >= reg || reg <= 0) return 0;
  return Math.round(((reg - sale) / reg) * 100);
}
