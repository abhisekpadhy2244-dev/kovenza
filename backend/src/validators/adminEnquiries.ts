import { z } from 'zod';
import { emptyToUndefined, text } from './common';

const STATUSES = ['NEW', 'IN_REVIEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'CLOSED', 'SPAM'] as const;

export const enquiryListQuery = z.object({
  status: z.preprocess(emptyToUndefined, z.enum(STATUSES).optional()),
  q: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  assigned: z.preprocess(emptyToUndefined, z.enum(['me', 'unassigned']).optional()),
  due: z.preprocess(emptyToUndefined, z.enum(['true']).optional()),
  page: z.preprocess(
    (value) => (value === undefined || value === '' ? undefined : value),
    z.coerce.number().int().min(1).max(10000).default(1),
  ),
});

export const enquiryExportQuery = enquiryListQuery.omit({ page: true });

export const enquiryUpdateSchema = z
  .object({
    status: z.enum(STATUSES).optional(),
    assignedToId: z.string().trim().min(1).max(40).nullable().optional(),
    followUpAt: z
      .string()
      .datetime({ offset: true, message: 'Enter a valid date and time' })
      .nullable()
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Nothing to update' });

export const enquiryNoteSchema = z.object({ body: text('Note', 1, 2000) });