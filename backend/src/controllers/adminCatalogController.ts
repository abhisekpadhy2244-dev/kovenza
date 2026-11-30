import * as service from '../services/catalogAdmin';
import { asyncHandler } from '../utils/asyncHandler';
import { HttpError } from '../utils/httpError';
import {
  caseStudyListQuery,
  caseStudySchema,
  casePublishSchema,
  imageAltSchema,
  industrySchema,
  serviceSchema,
} from '../validators/adminCatalog';

const param = (value: unknown) => String(value);
const noStore = (res: { set: (name: string, value: string) => unknown }) => res.set('Cache-Control', 'no-store');

// Services
export const listServices = asyncHandler(async (_req, res) => {
  noStore(res);
  res.json({ items: await service.listServices() });
});
export const updateService = asyncHandler(async (req, res) => {
  await service.updateService(req, param(req.params.id), serviceSchema.parse(req.body));
  res.json({ ok: true });
});
export const uploadServiceImage = asyncHandler(async (req, res) => {
  if (!req.file) throw HttpError.badRequest('Please choose an image to upload.');
  res.json(await service.setServiceImage(req, param(req.params.id), req.file));
});
export const removeServiceImage = asyncHandler(async (req, res) => {
  await service.removeServiceImage(req, param(req.params.id));
  res.json({ ok: true });
});

// Industries
export const listIndustries = asyncHandler(async (_req, res) => {
  noStore(res);
  res.json({ items: await service.listIndustries() });
});
export const updateIndustry = asyncHandler(async (req, res) => {
  await service.updateIndustry(req, param(req.params.id), industrySchema.parse(req.body));
  res.json({ ok: true });
});

// Case studies
export const caseStudyOptions = asyncHandler(async (_req, res) => {
  noStore(res);
  res.json(await service.caseStudyOptions());
});
export const listCaseStudies = asyncHandler(async (req, res) => {
  noStore(res);
  res.json(await service.listCaseStudies(caseStudyListQuery.parse(req.query)));
});
export const getCaseStudy = asyncHandler(async (req, res) => {
  noStore(res);
  res.json(await service.getCaseStudy(param(req.params.id)));
});
export const createCaseStudy = asyncHandler(async (req, res) => {
  res.status(201).json(await service.createCaseStudy(req, caseStudySchema.parse(req.body)));
});
export const updateCaseStudy = asyncHandler(async (req, res) => {
  await service.updateCaseStudy(req, param(req.params.id), caseStudySchema.parse(req.body));
  res.json({ ok: true });
});
export const publishCaseStudy = asyncHandler(async (req, res) => {
  const { publish } = casePublishSchema.parse(req.body);
  await service.setCaseStudyPublished(req, param(req.params.id), publish);
  res.json({ ok: true });
});
export const deleteCaseStudy = asyncHandler(async (req, res) => {
  await service.deleteCaseStudy(req, param(req.params.id));
  res.json({ ok: true });
});
export const uploadCaseStudyImage = asyncHandler(async (req, res) => {
  const { altText } = imageAltSchema.parse(req.body);
  if (!req.file) throw HttpError.badRequest('Please choose an image to upload.');
  res.status(201).json(await service.addCaseStudyImage(req, param(req.params.id), req.file, altText));
});
export const deleteCaseStudyImage = asyncHandler(async (req, res) => {
  await service.deleteCaseStudyImage(req, param(req.params.id), param(req.params.assetId));
  res.json({ ok: true });
});
export const setCaseStudyCover = asyncHandler(async (req, res) => {
  await service.setCaseStudyCover(req, param(req.params.id), param(req.params.assetId));
  res.json({ ok: true });
});