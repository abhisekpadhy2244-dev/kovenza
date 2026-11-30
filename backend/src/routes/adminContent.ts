import { Router } from 'express';
import * as controller from '../controllers/adminContentController';
import { requirePermission } from '../middleware/rbac';

export const adminContentRouter = Router();
adminContentRouter.get('/', requirePermission('content:manage'), controller.listContent);
adminContentRouter.put('/:key', requirePermission('content:manage'), controller.saveContent);

export const adminSeoRouter = Router();
adminSeoRouter.get('/', requirePermission('seo:manage'), controller.listSeo);
adminSeoRouter.put('/', requirePermission('seo:manage'), controller.saveSeo);
adminSeoRouter.delete('/', requirePermission('seo:manage'), controller.resetSeo);