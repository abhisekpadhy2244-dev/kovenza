import * as service from '../services/siteContent';
import { asyncHandler } from '../utils/asyncHandler';

export const listContent = asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ content: await service.getAllContent() });
});

export const saveContent = asyncHandler(async (req, res) => {
  res.json({ data: await service.saveContent(req, String(req.params.key), req.body) });
});

export const listSeo = asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ pages: await service.listSeo() });
});

export const saveSeo = asyncHandler(async (req, res) => {
  await service.saveSeo(req, req.body);
  res.json({ ok: true });
});

export const resetSeo = asyncHandler(async (req, res) => {
  await service.resetSeo(req, req.query);
  res.json({ ok: true });
});