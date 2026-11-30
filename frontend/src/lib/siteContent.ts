import { siteConfig } from './site';

export interface SeoOverride {
  title: string;
  description: string;
  ogImageUrl: string | null;
  noIndex: boolean;
}

export interface SiteContent {
  content: {
    'home.hero': { description: string };
    'home.intro': { paragraph1: string; paragraph2: string };
    'home.cta': { description: string };
    'about.story': { body: string };
    'site.banner': { enabled: boolean; text: string; linkLabel: string; linkHref: string };
    'site.contact': { email: string; whatsappNumber: string; phone: string; address: string };
    'site.social': { instagram: string; linkedin: string; youtube: string; x: string };
  };
  seo: Record<string, SeoOverride>;
}

// Used when the API cannot be reached. Mirrors the defaults in the backend.
const FALLBACK: SiteContent = {
  content: {
    'home.hero': {
      description:
        'We connect ambitious brands with influential creators to build meaningful collaborations, impactful campaigns, and lasting digital connections.',
    },
    'home.intro': {
      paragraph1:
        'KOVÉNZA connects brands with creators, influencers, content producers and digital communities to develop meaningful marketing collaborations and campaigns.',
      paragraph2:
        'Brands tell us what they want to achieve. We help find the right voices, shape the partnership and coordinate the work, so the result feels relevant to the audience it is made for.',
    },
    'home.cta': {
      description: 'Tell us what your brand wants to achieve, or apply to be part of our creator network.',
    },
    'about.story': { body: '' },
    'site.banner': { enabled: false, text: '', linkLabel: '', linkHref: '' },
    'site.contact': { email: '', whatsappNumber: '', phone: '', address: '' },
    'site.social': { instagram: '', linkedin: '', youtube: '', x: '' },
  },
  seo: {},
};

/** Server-side only. Cached for 60 seconds. */
export async function getSiteContent(): Promise<SiteContent> {
  const base = (process.env.BACKEND_URL || 'http://localhost:4000').replace(/\/$/, '');
  try {
    const response = await fetch(`${base}/api/public/site-content`, { next: { revalidate: 60 } });
    if (!response.ok) return FALLBACK;
    const data = (await response.json()) as {
      content?: Record<string, Record<string, unknown>>;
      seo?: Record<string, SeoOverride>;
    };

    const merged = { ...FALLBACK.content } as Record<string, Record<string, unknown>>;
    for (const key of Object.keys(merged)) {
      merged[key] = { ...merged[key], ...(data.content?.[key] ?? {}) };
    }
    return { content: merged as unknown as SiteContent['content'], seo: data.seo ?? {} };
  } catch {
    return FALLBACK;
  }
}

const envSocial = (label: string) => siteConfig.social.find((item) => item.label === label)?.href ?? '';

/** Contact details and social links: CMS values first, then the environment values as a fallback. */
export async function getSiteContact() {
  const { content } = await getSiteContent();
  const c = content['site.contact'];
  const s = content['site.social'];

  const contact = {
    email: c.email || siteConfig.email,
    whatsappNumber: (c.whatsappNumber || siteConfig.whatsappNumber).replace(/\D/g, ''),
    phone: c.phone,
    address: c.address,
  };

  const social = [
    { label: 'Instagram', href: s.instagram || envSocial('Instagram') },
    { label: 'LinkedIn', href: s.linkedin || envSocial('LinkedIn') },
    { label: 'YouTube', href: s.youtube || envSocial('YouTube') },
    { label: 'X', href: s.x || envSocial('X') },
  ].filter((item) => item.href);

  return { contact, social };
}