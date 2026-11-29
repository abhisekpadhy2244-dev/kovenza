import { Router } from 'express';
import * as controller from '../controllers/adminEnquiriesController';
import { requirePermission } from '../middleware/rbac';

export const adminEnquiriesRouter = Router();

adminEnquiriesRouter.get('/', requirePermission('enquiries:read'), controller.listEnquiries);
adminEnquiriesRouter.get('/assignees', requirePermission('enquiries:read'), controller.listAssignees);
adminEnquiriesRouter.get('/export', requirePermission('enquiries:export'), controller.exportEnquiries);
adminEnquiriesRouter.get('/:id', requirePermission('enquiries:read'), controller.getEnquiry);

adminEnquiriesRouter.patch('/:id', requirePermission('enquiries:manage'), controller.updateEnquiry);
adminEnquiriesRouter.post('/:id/notes', requirePermission('enquiries:manage'), controller.addEnquiryNote);