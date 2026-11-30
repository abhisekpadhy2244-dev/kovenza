import { Router } from 'express';
import * as controller from '../controllers/adminCatalogController';
import { requirePermission } from '../middleware/rbac';
import { singleUpload } from '../middleware/upload';

const manage = requirePermission('content:manage');

export const adminServicesRouter = Router();
adminServicesRouter.use(manage);
adminServicesRouter.get('/', controller.listServices);
adminServicesRouter.put('/:id', controller.updateService);
adminServicesRouter.post('/:id/image', ...singleUpload('image', 'image'), controller.uploadServiceImage);
adminServicesRouter.delete('/:id/image', controller.removeServiceImage);

export const adminIndustriesRouter = Router();
adminIndustriesRouter.use(manage);
adminIndustriesRouter.get('/', controller.listIndustries);
adminIndustriesRouter.put('/:id', controller.updateIndustry);

export const adminCaseStudiesRouter = Router();
adminCaseStudiesRouter.use(manage);
adminCaseStudiesRouter.get('/', controller.listCaseStudies);
adminCaseStudiesRouter.get('/options', controller.caseStudyOptions);
adminCaseStudiesRouter.post('/', controller.createCaseStudy);
adminCaseStudiesRouter.get('/:id', controller.getCaseStudy);
adminCaseStudiesRouter.put('/:id', controller.updateCaseStudy);
adminCaseStudiesRouter.delete('/:id', controller.deleteCaseStudy);
adminCaseStudiesRouter.post('/:id/publish', controller.publishCaseStudy);
adminCaseStudiesRouter.post('/:id/images', ...singleUpload('image', 'image'), controller.uploadCaseStudyImage);
adminCaseStudiesRouter.delete('/:id/images/:assetId', controller.deleteCaseStudyImage);
adminCaseStudiesRouter.post('/:id/images/:assetId/cover', controller.setCaseStudyCover);