import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { HttpError } from '../utils/httpError';
import type { CreatorListQuery } from '../validators/publicCreators';

const PAGE_SIZE = 12;

// The one rule for what is public: approved by the team AND published.
const PUBLIC: Prisma.CreatorProfileWhereInput = { status: 'APPROVED', isPublished: true };

const AUDIENCE: Record<string, { gte?: number; lt?: number }> = {
  'under-10k': { lt: 10_000 },
  '10k-50k': { gte: 10_000, lt: 50_000 },
  '50k-100k': { gte: 50_000, lt: 100_000 },
  '100k-500k': { gte: 100_000, lt: 500_000 },
  '500k-plus': { gte: 500_000 },
};

// Fixed list of safe fields. Nothing outside this list can reach the public.
const SELECT = {
  slug: true,
  displayName: true,
  shortIntro: true,
  biography: true,
  niches: true,
  country: true,
  city: true,
  languages: true,
  audienceSize: true,
  audienceVerified: true,
  collaborationInterests: true,
  category: { select: { name: true, slug: true } },
  assets: { where: { purpose: 'PROFILE_PHOTO' as const, isPublic: true }, take: 1, select: { url: true, altText: true } },
  socialAccounts: {
    orderBy: { platform: 'asc' as const },
    select: { platform: true, handle: true, url: true, isVerified: true, followerCount: true },
  },
} satisfies Prisma.CreatorProfileSelect;

type Row = Prisma.CreatorProfileGetPayload<{ select: typeof SELECT }>;

function toPublic(row: Row) {
  return {
    slug: row.slug,
    displayName: row.displayName,
    shortIntro: row.shortIntro,
    category: row.category.name,
    niches: row.niches,
    country: row.country,
    city: row.city,
    languages: row.languages,
    // Unverified numbers are never shown.
    audienceSize: row.audienceVerified ? row.audienceSize : null,
    photoUrl: row.assets[0]?.url ?? null,
    photoAlt: row.assets[0]?.altText ?? `Profile photo of ${row.displayName}`,
    socialAccounts: row.socialAccounts.map((social) => ({
      platform: social.platform,
      handle: social.handle,
      url: social.url,
      verified: social.isVerified,
      followerCount: social.isVerified ? social.followerCount : null,
    })),
  };
}

export async function listPublicCreators(query: CreatorListQuery) {
  const and: Prisma.CreatorProfileWhereInput[] = [PUBLIC];

  if (query.q) {
    and.push({
      OR: [
        { displayName: { contains: query.q, mode: 'insensitive' } },
        { shortIntro: { contains: query.q, mode: 'insensitive' } },
      ],
    });
  }
  if (query.category) and.push({ category: { slug: query.category } });
  if (query.country) and.push({ country: query.country });
  if (query.language) and.push({ languages: { has: query.language } });
  if (query.niche) and.push({ niches: { has: query.niche } });
  if (query.platform) and.push({ socialAccounts: { some: { platform: query.platform } } });
  if (query.audience) {
    // Only verified numbers can be matched.
    and.push({ audienceVerified: true, audienceSize: AUDIENCE[query.audience] });
  }

  const where: Prisma.CreatorProfileWhereInput = { AND: and };
  const [rows, total] = await Promise.all([
    prisma.creatorProfile.findMany({
      where,
      select: SELECT,
      orderBy: [{ publishedAt: 'desc' }, { displayName: 'asc' }],
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.creatorProfile.count({ where }),
  ]);

  return { items: rows.map(toPublic), total, page: query.page, pageSize: PAGE_SIZE };
}

/** Dropdown options built only from creators that are actually public. */
export async function getPublicCreatorFilters() {
  const rows = await prisma.creatorProfile.findMany({
    where: PUBLIC,
    select: {
      country: true,
      languages: true,
      niches: true,
      category: { select: { name: true, slug: true } },
      socialAccounts: { select: { platform: true } },
    },
  });

  const categories = new Map<string, string>();
  const countries = new Set<string>();
  const languages = new Set<string>();
  const niches = new Set<string>();
  const platforms = new Set<string>();

  for (const row of rows) {
    categories.set(row.category.slug, row.category.name);
    countries.add(row.country);
    row.languages.forEach((item) => languages.add(item));
    row.niches.forEach((item) => niches.add(item));
    row.socialAccounts.forEach((item) => platforms.add(item.platform));
  }

  const sorted = (set: Set<string>) => Array.from(set).sort((a, b) => a.localeCompare(b, 'en'));

  return {
    total: rows.length,
    categories: Array.from(categories, ([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name, 'en')),
    countries: sorted(countries),
    languages: sorted(languages),
    niches: sorted(niches),
    platforms: sorted(platforms),
  };
}

export async function getPublicCreator(slug: string) {
  const row = await prisma.creatorProfile.findFirst({ where: { slug, ...PUBLIC }, select: SELECT });
  if (!row) throw HttpError.notFound('Creator not found');
  return { ...toPublic(row), biography: row.biography, collaborationInterests: row.collaborationInterests };
}