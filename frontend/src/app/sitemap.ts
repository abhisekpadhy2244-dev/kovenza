import type { MetadataRoute } from 'next';
import { getSiteContent } from '@/lib/siteContent';
import { siteConfig } from '@/lib/site';

export const dynamic = 'force-dynamic';

const STATIC_PATHS = [
  '/',
  '/about',
  '/services',
  '/industries',
  '/creators',
  '/our-work',
  '/contact',
  '/brand-enquiry',
  '/become-a-creator',
];

interface Entry {
  slug: string;
  updatedAt: string;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.BACKEND_URL || 'http://localhost:4000').replace(/\/$/, '');
  const { seo } = await getSiteContent();

  // Pages the team marked "do not list" are left out.
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.filter((path) => !seo[path]?.noIndex).map((path) => ({
    url: `${siteConfig.url}${path === '/' ? '' : path}`,
    changeFrequency: 'weekly',
    priority: path === '/' ? 1 : 0.7,
  }));

  try {
    const response = await fetch(`${base}/api/public/sitemap`, { next: { revalidate: 3600 } });
    if (response.ok) {
      const data = (await response.json()) as { creators: Entry[]; caseStudies: Entry[] };
      for (const item of data.creators) {
        entries.push({
          url: `${siteConfig.url}/creators/${item.slug}`,
          lastModified: new Date(item.updatedAt),
          changeFrequency: 'monthly',
          priority: 0.5,
        });
      }
      for (const item of data.caseStudies) {
        entries.push({
          url: `${siteConfig.url}/our-work/${item.slug}`,
          lastModified: new Date(item.updatedAt),
          changeFrequency: 'monthly',
          priority: 0.6,
        });
      }
    }
  } catch {
    // If the API is unreachable, the fixed pages are still listed.
  }

  return entries;
}