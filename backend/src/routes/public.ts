import { Router } from 'express';
import { getPublicIndustries, getPublicServices } from '../controllers/publicCatalogController';
import { getSiteContent } from '../controllers/publicContentController';
import {
  getFormOptions,
  submitBrandEnquiry,
  submitCreatorApplication,
} from '../controllers/publicController';
import { formLimiter } from '../middleware/rateLimit';
import { singleUpload } from '../middleware/upload';

export const publicRouter = Router();

publicRouter.get('/form-options', getFormOptions);
publicRouter.get('/site-content', getSiteContent);
publicRouter.get('/services', getPublicServices);
publicRouter.get('/industries', getPublicIndustries);

publicRouter.post('/brand-enquiries', formLimiter, submitBrandEnquiry);

// multipart/form-data: the optional media kit arrives in the "mediaKit" field.
publicRouter.post(
  '/creator-applications',
  formLimiter,
  ...singleUpload('mediaKit', 'document'),
  submitCreatorApplication,
);