import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { HttpError } from '../utils/httpError';

const PAGE_SIZE = 9;

// The one rule for what is public: published by the team.
const PUBLIC: Prisma.CaseStudyWhereInput = { status: 'PUBLISHED' };

function parseResults(value: unknown): { label: string; value: string }[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is { label: string; value: string } =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as { label?: unknown }).label === 'string' &&
      typeof (item as { value?: unknown }).value === 'string',
  );
}

export async function listPublicCaseStudies(page: number) {
  const [rows, total] = await Promise.all([
    prisma.caseStudy.findMany({
      where: PUBLIC,
      orderBy: { publishedAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        slug: true,
        title: true,
        brandName: true,
        overview: true,
        industry: { select: { name: true } },
        assets: {
          where: { purpose: 'CASE_STUDY_MEDIA', isPublic: true },
          orderBy: [{ isCover: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true, altText: true },
        },
      },
    }),
    prisma.caseStudy.count({ where: PUBLIC }),
  ]);

  return {
    items: rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      brandName: row.brandName,
      overview: row.overview,
      industry: row.industry?.name ?? null,
      coverUrl: row.assets[0]?.url ?? null,
      coverAlt: row.assets[0]?.altText ?? row.title,
    })),
    total,
    page,
    pageSize: PAGE_SIZE,
  };
}

export async function getPublicCaseStudy(slug: string) {
  const row = await prisma.caseStudy.findFirst({
    where: { slug, ...PUBLIC },
    select: {
      slug: true,
      title: true,
      brandName: true,
      goal: true,
      overview: true,
      challenge: true,
      strategy: true,
      creatorSelection: true,
      execution: true,
      outcome: true,
      creatorCategories: true,
      deliverables: true,
      verifiedResults: true,
      seoTitle: true,
      seoDescription: true,
      publishedAt: true,
      updatedAt: true,
      industry: { select: { name: true } },
      assets: {
        where: { purpose: 'CASE_STUDY_MEDIA', isPublic: true },
        orderBy: [{ isCover: 'desc' }, { sortOrder: 'asc' }],
        select: { url: true, altText: true, isCover: true },
      },
    },
  });
  if (!row) throw HttpError.notFound('Case study not found');

  return {
    slug: row.slug,
    title: row.title,
    brandName: row.brandName,
    industry: row.industry?.name ?? null,
    goal: row.goal,
    overview: row.overview,
    challenge: row.challenge,
    strategy: row.strategy,
    creatorSelection: row.creatorSelection,
    execution: row.execution,
    outcome: row.outcome,
    creatorCategories: row.creatorCategories,
    deliverables: row.deliverables,
    verifiedResults: parseResults(row.verifiedResults),
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    images: row.assets.map((asset) => ({ url: asset.url, altText: asset.altText ?? row.title, isCover: asset.isCover })),
  };
}

/** Only addresses that are public today. */
export async function getSitemapEntries() {
  const [creators, caseStudies] = await Promise.all([
    prisma.creatorProfile.findMany({
      where: { status: 'APPROVED', isPublished: true },
      select: { slug: true, updatedAt: true },
      take: 5000,
    }),
    prisma.caseStudy.findMany({
      where: PUBLIC,
      select: { slug: true, updatedAt: true },
      take: 5000,
    }),
  ]);
  return { creators, caseStudies };
}