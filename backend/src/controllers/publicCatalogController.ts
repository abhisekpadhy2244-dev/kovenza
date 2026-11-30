import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';

export const getPublicServices = asyncHandler(async (_req, res) => {
  const items = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      slug: true,
      name: true,
      summary: true,
      description: true,
      benefits: true,
      imageUrl: true,
      imageAlt: true,
    },
  });
  res.set('Cache-Control', 'public, max-age=30');
  res.json({ items });
});

export const getPublicIndustries = asyncHandler(async (_req, res) => {
  const items = await prisma.industry.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      slug: true,
      name: true,
      introduction: true,
      suitableCategories: true,
      campaignTypes: true,
      opportunities: true,
    },
  });
  res.set('Cache-Control', 'public, max-age=30');
  res.json({ items });
});