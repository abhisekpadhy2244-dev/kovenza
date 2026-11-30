import type { Request } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { SEO_PAGES } from '../config/seoPages';
import { CONTENT_DEFS, CONTENT_KEYS, isContentKey } from '../config/siteContentDefs';
import { logActivity } from '../utils/activity';
import { HttpError } from '../utils/httpError';
import { seoResetQuery, seoSchema } from '../validators/adminSeo';

const LOCALE = 'en';

/** Stored values merged over the defaults, so every block always has every field. */
export async function getAllContent(): Promise<Record<string, Record<string, unknown>>> {
  const rows = await prisma.websiteContent.findMany({
    where: { locale: LOCALE, status: 'PUBLISHED', key: { in: [...CONTENT_KEYS] } },
  });

  const result: Record<string, Record<string, unknown>> = {};
  for (const key of CONTENT_KEYS) {
    const row = rows.find((item) => item.key === key);
    const stored =
      row && row.data && typeof row.data === 'object' && !Array.isArray(row.data)
        ? (row.data as Record<string, unknown>)
        : {};
    result[key] = { ...CONTENT_DEFS[key].defaults, ...stored };
  }
  return result;
}

export async function getSeoOverrides() {
  const rows = await prisma.pageSeo.findMany({ where: { locale: LOCALE } });
  return Object.fromEntries(
    rows.map((row) => [
      row.path,
      { title: row.title, description: row.description, ogImageUrl: row.ogImageUrl, noIndex: row.noIndex },
    ]),
  );
}

export async function getPublicSiteContent() {
  const [content, seo] = await Promise.all([getAllContent(), getSeoOverrides()]);
  return { content, seo };
}

export async function saveContent(req: Request, key: string, body: unknown) {
  if (!isContentKey(key)) throw HttpError.notFound('Unknown content block');

  const data = CONTENT_DEFS[key].schema.parse(body) as Prisma.InputJsonValue;
  const actorId = req.auth!.user.id;

  await prisma.websiteContent.upsert({
    where: { key_locale: { key, locale: LOCALE } },
    create: { key, locale: LOCALE, data, status: 'PUBLISHED', updatedById: actorId },
    update: { data, status: 'PUBLISHED', updatedById: actorId },
  });

  await logActivity({ req, action: 'content.updated', entityType: 'WebsiteContent', metadata: { key } });
  return data;
}

export async function listSeo() {
  const overrides = await getSeoOverrides();
  return SEO_PAGES.map((page) => ({
    path: page.path,
    label: page.label,
    override: overrides[page.path] ?? null,
  }));
}

export async function saveSeo(req: Request, body: unknown) {
  const input = seoSchema.parse(body);

  await prisma.pageSeo.upsert({
    where: { path_locale: { path: input.path, locale: LOCALE } },
    create: {
      path: input.path,
      locale: LOCALE,
      title: input.title,
      description: input.description,
      ogImageUrl: input.ogImageUrl ?? null,
      noIndex: input.noIndex,
    },
    update: {
      title: input.title,
      description: input.description,
      ogImageUrl: input.ogImageUrl ?? null,
      noIndex: input.noIndex,
    },
  });

  await logActivity({ req, action: 'seo.updated', entityType: 'PageSeo', metadata: { path: input.path } });
}

export async function resetSeo(req: Request, query: unknown) {
  const { path } = seoResetQuery.parse(query);
  await prisma.pageSeo.deleteMany({ where: { path, locale: LOCALE } });
  await logActivity({ req, action: 'seo.reset', entityType: 'PageSeo', metadata: { path } });
}