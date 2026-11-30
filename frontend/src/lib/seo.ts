import type { Metadata } from 'next';
import { getSiteContent } from './siteContent';

/** Takes a page's built-in metadata and applies any SEO override saved in the admin area. */
export async function withSeo(fallback: Metadata): Promise<Metadata> {
  const canonical = fallback.alternates?.canonical;
  const path = typeof canonical === 'string' ? canonical : '/';

  const { seo } = await getSiteContent();
  const override = seo[path];
  if (!override) return fallback;

  return {
    ...fallback,
    title: override.title,
    description: override.description,
    openGraph: {
      title: override.title,
      description: override.description,
      ...(override.ogImageUrl ? { images: [{ url: override.ogImageUrl }] } : {}),
    },
    ...(override.noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}