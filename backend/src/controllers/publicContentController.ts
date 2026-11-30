import { getPublicSiteContent } from '../services/siteContent';
import { asyncHandler } from '../utils/asyncHandler';

/** Public, non-sensitive site text and SEO overrides. */
export const getSiteContent = asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'public, max-age=30');
  res.json(await getPublicSiteContent());
});