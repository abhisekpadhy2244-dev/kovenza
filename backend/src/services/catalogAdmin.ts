import type { Request } from 'express';
import type { ContentStatus, Prisma } from '@prisma/client';
import { deleteStored, uploadBuffer } from '../config/cloudinary';
import { prisma } from '../config/prisma';
import { safeFileName } from '../middleware/upload';
import { logActivity } from '../utils/activity';
import { HttpError } from '../utils/httpError';
import { randomToken } from '../utils/security';
import type { CaseStudyInput, IndustryInput, ServiceInput } from '../validators/adminCatalog';

const PAGE_SIZE = 20;
const MAX_CASE_IMAGES = 8;

const actorOf = (req: Request) => req.auth!.user.id;

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

export async function listServices() {
  return prisma.service.findMany({
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      summary: true,
      description: true,
      benefits: true,
      imageUrl: true,
      imageAlt: true,
      isActive: true,
    },
  });
}

export async function updateService(req: Request, id: string, input: ServiceInput) {
  const result = await prisma.service.updateMany({
    where: { id },
    data: {
      name: input.name,
      summary: input.summary,
      description: input.description,
      benefits: input.benefits,
      imageAlt: input.imageAlt ?? null,
      isActive: input.isActive,
    },
  });
  if (result.count === 0) throw HttpError.notFound('Service not found');
  await logActivity({ req, action: 'service.updated', entityType: 'Service', entityId: id });
}

export async function setServiceImage(req: Request, id: string, file: Express.Multer.File) {
  const service = await prisma.service.findUnique({ where: { id } });
  if (!service) throw HttpError.notFound('Service not found');

  const stored = await uploadBuffer(file.buffer, { folder: 'services', kind: 'image' });
  const previous = service.imageUrl
    ? await prisma.uploadedAsset.findFirst({ where: { url: service.imageUrl, purpose: 'SERVICE_IMAGE' } })
    : null;

  const imageAlt = service.imageAlt || `Illustration for ${service.name}`;
  const operations: Prisma.PrismaPromise<unknown>[] = [
    prisma.service.update({ where: { id }, data: { imageUrl: stored.url, imageAlt } }),
    prisma.uploadedAsset.create({
      data: {
        kind: 'IMAGE',
        purpose: 'SERVICE_IMAGE',
        provider: 'cloudinary',
        publicId: stored.publicId,
        url: stored.url,
        mimeType: file.mimetype,
        sizeBytes: stored.sizeBytes || file.size,
        originalName: safeFileName(file.originalname),
        width: stored.width,
        height: stored.height,
        altText: imageAlt,
        isPublic: true,
        uploadedById: actorOf(req),
      },
    }),
  ];
  if (previous) operations.push(prisma.uploadedAsset.delete({ where: { id: previous.id } }));

  try {
    await prisma.$transaction(operations);
  } catch (error) {
    await deleteStored(stored.publicId, 'image').catch(() => undefined);
    throw error;
  }

  if (previous) await deleteStored(previous.publicId, 'image').catch(() => undefined);
  await logActivity({ req, action: 'service.image_changed', entityType: 'Service', entityId: id });
  return { imageUrl: stored.url, imageAlt };
}

export async function removeServiceImage(req: Request, id: string) {
  const service = await prisma.service.findUnique({ where: { id } });
  if (!service) throw HttpError.notFound('Service not found');
  if (!service.imageUrl) return;

  const asset = await prisma.uploadedAsset.findFirst({ where: { url: service.imageUrl, purpose: 'SERVICE_IMAGE' } });
  const operations: Prisma.PrismaPromise<unknown>[] = [
    prisma.service.update({ where: { id }, data: { imageUrl: null, imageAlt: null } }),
  ];
  if (asset) operations.push(prisma.uploadedAsset.delete({ where: { id: asset.id } }));
  await prisma.$transaction(operations);

  if (asset) await deleteStored(asset.publicId, 'image').catch(() => undefined);
  await logActivity({ req, action: 'service.image_removed', entityType: 'Service', entityId: id });
}

// ---------------------------------------------------------------------------
// Industries
// ---------------------------------------------------------------------------

export async function listIndustries() {
  return prisma.industry.findMany({
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      introduction: true,
      suitableCategories: true,
      campaignTypes: true,
      opportunities: true,
      isActive: true,
    },
  });
}

export async function updateIndustry(req: Request, id: string, input: IndustryInput) {
  const result = await prisma.industry.updateMany({ where: { id }, data: input });
  if (result.count === 0) throw HttpError.notFound('Industry not found');
  await logActivity({ req, action: 'industry.updated', entityType: 'Industry', entityId: id });
}

// ---------------------------------------------------------------------------
// Case studies
// ---------------------------------------------------------------------------

function slugify(value: string): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return slug || 'case-study';
}

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${randomToken(2)}`;
    const taken = await prisma.caseStudy.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!taken) return candidate;
  }
  return `${base}-${randomToken(4)}`;
}

async function checkIndustry(industryId?: string): Promise<string | null> {
  if (!industryId) return null;
  const industry = await prisma.industry.findUnique({ where: { id: industryId }, select: { id: true } });
  if (!industry) {
    throw HttpError.badRequest('Please check the highlighted fields.', { industryId: ['Choose a valid industry'] });
  }
  return industry.id;
}

function toData(input: CaseStudyInput, industryId: string | null) {
  return {
    title: input.title,
    brandName: input.brandName,
    industryId,
    goal: input.goal ?? null,
    overview: input.overview,
    challenge: input.challenge,
    strategy: input.strategy,
    creatorSelection: input.creatorSelection,
    execution: input.execution,
    outcome: input.outcome,
    creatorCategories: input.creatorCategories,
    deliverables: input.deliverables,
    verifiedResults: input.verifiedResults as Prisma.InputJsonValue,
    seoTitle: input.seoTitle ?? null,
    seoDescription: input.seoDescription ?? null,
  };
}

export async function caseStudyOptions() {
  const [industries, categories] = await Promise.all([
    prisma.industry.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } }),
    prisma.creatorCategory.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } }),
  ]);
  return { industries, categories };
}

export async function listCaseStudies(query: { status?: ContentStatus; page: number }) {
  const where: Prisma.CaseStudyWhereInput = query.status ? { status: query.status } : {};
  const [items, total] = await Promise.all([
    prisma.caseStudy.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        brandName: true,
        status: true,
        publishedAt: true,
        updatedAt: true,
        industry: { select: { name: true } },
      },
    }),
    prisma.caseStudy.count({ where }),
  ]);

  return {
    items: items.map((item) => ({ ...item, industry: item.industry?.name ?? null })),
    total,
    page: query.page,
    pageSize: PAGE_SIZE,
  };
}

export async function getCaseStudy(id: string) {
  const e = await prisma.caseStudy.findUnique({
    where: { id },
    include: {
      assets: {
        where: { purpose: 'CASE_STUDY_MEDIA' },
        orderBy: [{ isCover: 'desc' }, { sortOrder: 'asc' }],
      },
    },
  });
  if (!e) throw HttpError.notFound('Case study not found');

  const results = Array.isArray(e.verifiedResults)
    ? (e.verifiedResults as unknown[]).filter(
        (item): item is { label: string; value: string } =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as { label?: unknown }).label === 'string' &&
          typeof (item as { value?: unknown }).value === 'string',
      )
    : [];

  return {
    id: e.id,
    slug: e.slug,
    status: e.status,
    title: e.title,
    brandName: e.brandName,
    industryId: e.industryId,
    goal: e.goal,
    overview: e.overview,
    challenge: e.challenge,
    strategy: e.strategy,
    creatorSelection: e.creatorSelection,
    execution: e.execution,
    outcome: e.outcome,
    creatorCategories: e.creatorCategories,
    deliverables: e.deliverables,
    verifiedResults: results,
    seoTitle: e.seoTitle,
    seoDescription: e.seoDescription,
    publishedAt: e.publishedAt,
    images: e.assets.map((asset) => ({
      id: asset.id,
      url: asset.url,
      altText: asset.altText,
      isCover: asset.isCover,
    })),
  };
}

export async function createCaseStudy(req: Request, input: CaseStudyInput) {
  const industryId = await checkIndustry(input.industryId);
  const slug = await uniqueSlug(input.title);
  const created = await prisma.caseStudy.create({
    data: { slug, status: 'DRAFT', ...toData(input, industryId) },
  });
  await logActivity({ req, action: 'case_study.created', entityType: 'CaseStudy', entityId: created.id });
  return { id: created.id };
}

export async function updateCaseStudy(req: Request, id: string, input: CaseStudyInput) {
  const existing = await prisma.caseStudy.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw HttpError.notFound('Case study not found');

  const industryId = await checkIndustry(input.industryId);
  await prisma.caseStudy.update({ where: { id }, data: toData(input, industryId) });
  await logActivity({ req, action: 'case_study.updated', entityType: 'CaseStudy', entityId: id });
}

export async function setCaseStudyPublished(req: Request, id: string, publish: boolean) {
  const existing = await prisma.caseStudy.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw HttpError.notFound('Case study not found');

  await prisma.caseStudy.update({
    where: { id },
    data: publish ? { status: 'PUBLISHED', publishedAt: new Date() } : { status: 'DRAFT', publishedAt: null },
  });
  await logActivity({
    req,
    action: publish ? 'case_study.published' : 'case_study.unpublished',
    entityType: 'CaseStudy',
    entityId: id,
  });
}

export async function deleteCaseStudy(req: Request, id: string) {
  const existing = await prisma.caseStudy.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!existing) throw HttpError.notFound('Case study not found');

  const assets = await prisma.uploadedAsset.findMany({ where: { caseStudyId: id } });
  await prisma.$transaction([
    prisma.uploadedAsset.deleteMany({ where: { caseStudyId: id } }),
    prisma.caseStudy.delete({ where: { id } }),
  ]);
  for (const asset of assets) await deleteStored(asset.publicId, 'image').catch(() => undefined);

  await logActivity({
    req,
    action: 'case_study.deleted',
    entityType: 'CaseStudy',
    entityId: id,
    metadata: { title: existing.title },
  });
}

export async function addCaseStudyImage(req: Request, id: string, file: Express.Multer.File, altText: string) {
  const study = await prisma.caseStudy.findUnique({ where: { id }, select: { id: true } });
  if (!study) throw HttpError.notFound('Case study not found');

  const count = await prisma.uploadedAsset.count({ where: { caseStudyId: id, purpose: 'CASE_STUDY_MEDIA' } });
  if (count >= MAX_CASE_IMAGES) {
    throw HttpError.badRequest(`A case study can have up to ${MAX_CASE_IMAGES} images. Remove one first.`);
  }

  const stored = await uploadBuffer(file.buffer, { folder: 'case-studies', kind: 'image' });
  try {
    const asset = await prisma.uploadedAsset.create({
      data: {
        kind: 'IMAGE',
        purpose: 'CASE_STUDY_MEDIA',
        provider: 'cloudinary',
        publicId: stored.publicId,
        url: stored.url,
        mimeType: file.mimetype,
        sizeBytes: stored.sizeBytes || file.size,
        originalName: safeFileName(file.originalname),
        width: stored.width,
        height: stored.height,
        altText,
        isPublic: true,
        isCover: count === 0,
        sortOrder: count,
        uploadedById: actorOf(req),
        caseStudyId: id,
      },
    });
    await logActivity({ req, action: 'case_study.image_added', entityType: 'CaseStudy', entityId: id });
    return { id: asset.id };
  } catch (error) {
    await deleteStored(stored.publicId, 'image').catch(() => undefined);
    throw error;
  }
}

export async function deleteCaseStudyImage(req: Request, id: string, assetId: string) {
  const asset = await prisma.uploadedAsset.findFirst({
    where: { id: assetId, caseStudyId: id, purpose: 'CASE_STUDY_MEDIA' },
  });
  if (!asset) throw HttpError.notFound('Image not found');

  await prisma.uploadedAsset.delete({ where: { id: assetId } });
  if (asset.isCover) {
    const next = await prisma.uploadedAsset.findFirst({
      where: { caseStudyId: id, purpose: 'CASE_STUDY_MEDIA' },
      orderBy: { sortOrder: 'asc' },
    });
    if (next) await prisma.uploadedAsset.update({ where: { id: next.id }, data: { isCover: true } });
  }
  await deleteStored(asset.publicId, 'image').catch(() => undefined);
  await logActivity({ req, action: 'case_study.image_removed', entityType: 'CaseStudy', entityId: id });
}

export async function setCaseStudyCover(req: Request, id: string, assetId: string) {
  const asset = await prisma.uploadedAsset.findFirst({
    where: { id: assetId, caseStudyId: id, purpose: 'CASE_STUDY_MEDIA' },
    select: { id: true },
  });
  if (!asset) throw HttpError.notFound('Image not found');

  await prisma.$transaction([
    prisma.uploadedAsset.updateMany({ where: { caseStudyId: id, purpose: 'CASE_STUDY_MEDIA' }, data: { isCover: false } }),
    prisma.uploadedAsset.update({ where: { id: assetId }, data: { isCover: true } }),
  ]);
  await logActivity({ req, action: 'case_study.cover_changed', entityType: 'CaseStudy', entityId: id });
}