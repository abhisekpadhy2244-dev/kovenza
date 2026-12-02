export const PLATFORM_LABELS: Record<string, string> = {
  INSTAGRAM: 'Instagram',
  YOUTUBE: 'YouTube',
  TIKTOK: 'TikTok',
  FACEBOOK: 'Facebook',
  X: 'X',
  LINKEDIN: 'LinkedIn',
  SNAPCHAT: 'Snapchat',
  OTHER: 'Other',
};

export const AUDIENCE_OPTIONS = [
  { value: 'under-10k', label: 'Under 10K' },
  { value: '10k-50k', label: '10K to 50K' },
  { value: '50k-100k', label: '50K to 100K' },
  { value: '100k-500k', label: '100K to 500K' },
  { value: '500k-plus', label: '500K and above' },
];

export interface PublicSocial {
  platform: string;
  handle: string | null;
  url: string;
  verified: boolean;
  followerCount: number | null;
}

export interface PublicCreatorCard {
  slug: string;
  displayName: string;
  shortIntro: string;
  category: string;
  niches: string[];
  country: string;
  city: string | null;
  languages: string[];
  audienceSize: number | null;
  photoUrl: string | null;
  photoAlt: string;
  socialAccounts: PublicSocial[];
}

export interface PublicCreator extends PublicCreatorCard {
  biography: string;
  collaborationInterests: string | null;
}

export interface CreatorList {
  items: PublicCreatorCard[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreatorFilterOptions {
  total: number;
  categories: { slug: string; name: string }[];
  countries: string[];
  languages: string[];
  niches: string[];
  platforms: string[];
}

const base = () => (process.env.BACKEND_URL || 'http://localhost:4000').replace(/\/$/, '');

/** Each function returns null if the API cannot be reached. Server-side only. */
export async function getCreators(params: URLSearchParams): Promise<CreatorList | null> {
  try {
    const response = await fetch(`${base()}/api/public/creators?${params.toString()}`, { next: { revalidate: 60 } });
    return response.ok ? ((await response.json()) as CreatorList) : null;
  } catch {
    return null;
  }
}

export async function getCreatorFilters(): Promise<CreatorFilterOptions | null> {
  try {
    const response = await fetch(`${base()}/api/public/creators/filters`, { next: { revalidate: 60 } });
    return response.ok ? ((await response.json()) as CreatorFilterOptions) : null;
  } catch {
    return null;
  }
}

/** Returns null when the creator does not exist or is not public. Throws if the API is down. */
export async function getCreator(slug: string): Promise<PublicCreator | null> {
  const response = await fetch(`${base()}/api/public/creators/${encodeURIComponent(slug)}`, {
    next: { revalidate: 60 },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Could not load this creator right now.');
  return (await response.json()) as PublicCreator;
}

export function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(value);
}