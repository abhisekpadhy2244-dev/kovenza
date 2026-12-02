import * as service from '../services/publicCreators';
import { asyncHandler } from '../utils/asyncHandler';
import { creatorListQuery, creatorSlugParam } from '../validators/publicCreators';

const cache = (res: { set: (name: string, value: string) => unknown }) =>
  res.set('Cache-Control', 'public, max-age=30');

export const listCreators = asyncHandler(async (req, res) => {
  cache(res);
  res.json(await service.listPublicCreators(creatorListQuery.parse(req.query)));
});

export const creatorFilters = asyncHandler(async (_req, res) => {
  cache(res);
  res.json(await service.getPublicCreatorFilters());
});

export const getCreator = asyncHandler(async (req, res) => {
  cache(res);
  res.json(await service.getPublicCreator(creatorSlugParam.parse(req.params.slug)));
});