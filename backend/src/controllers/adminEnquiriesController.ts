import * as service from '../services/enquiryAdmin';
import { asyncHandler } from '../utils/asyncHandler';
import {
  enquiryExportQuery,
  enquiryListQuery,
  enquiryNoteSchema,
  enquiryUpdateSchema,
} from '../validators/adminEnquiries';

const param = (value: unknown) => String(value);

export const listEnquiries = asyncHandler(async (req, res) => {
  const { page, ...filters } = enquiryListQuery.parse(req.query);
  res.set('Cache-Control', 'no-store');
  res.json(await service.listEnquiries(req, filters, page));
});

export const listAssignees = asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ items: await service.listAssignees() });
});

export const getEnquiry = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(await service.getEnquiry(param(req.params.id)));
});

export const updateEnquiry = asyncHandler(async (req, res) => {
  await service.updateEnquiry(req, param(req.params.id), enquiryUpdateSchema.parse(req.body));
  res.json({ ok: true });
});

export const addEnquiryNote = asyncHandler(async (req, res) => {
  const { body } = enquiryNoteSchema.parse(req.body);
  res.status(201).json(await service.addEnquiryNote(req, param(req.params.id), body));
});

export const exportEnquiries = asyncHandler(async (req, res) => {
  const filters = enquiryExportQuery.parse(req.query);
  const csv = await service.exportEnquiriesCsv(req, filters);
  const day = new Date().toISOString().slice(0, 10);
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="kovenza-enquiries-${day}.csv"`,
    'Cache-Control': 'no-store',
  });
  res.send(csv);
});