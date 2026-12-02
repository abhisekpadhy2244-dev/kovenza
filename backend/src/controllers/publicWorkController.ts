import { z } from 'zod';
import * as service from '../services/publicWork';
import { asyncHandler } from '../utils/asyncHandler';

const pageQuery = z.object({
  page: z.preprocess(
    (value) => (value === undefined || value === '' ? undefined : value),
    z.coerce.number().int().min(1).max(10000).default(1),
  ),
});
const slugParam = z.string().trim().min(1).max(100);

const cache = (res: { set: (name: string, value: string) => unknown }) =>
  res.set('Cache-Control', 'public, max-age=30');

export const listCaseStudies = asyncHandler(async (req, res) => {
  cache(res);
  res.json(await service.listPublicCaseStudies(pageQuery.parse(req.query).page));
});

export const getCaseStudy = asyncHandler(async (req, res) => {
  cache(res);
  res.json(await service.getPublicCaseStudy(slugParam.parse(req.params.slug)));
});

export const getSitemap = asyncHandler(async (_req, res) => {
  cache(res);
  res.json(await service.getSitemapEntries());
});