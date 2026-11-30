import { z } from 'zod';
import { emptyToUndefined, optionalText, recordId, text } from './common';

const list = (label: string, min: number, max: number, itemMax: number) =>
  z
    .array(text(label, 2, itemMax), {
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be a list`,
    })
    .min(min, `Add at least ${min} ${min === 1 ? 'entry' : 'entries'}`)
    .max(max, `Add up to ${max} entries`);

export const serviceSchema = z.object({
  name: text('Name', 2, 80),
  summary: text('Summary', 10, 200),
  description: text('Description', 10, 1000),
  benefits: list('Benefit', 1, 6, 160),
  imageAlt: optionalText('Image description', 150),
  isActive: z.boolean({ required_error: 'Choose whether to show this service' }),
});

export const industrySchema = z.object({
  name: text('Name', 2, 80),
  introduction: text('Introduction', 20, 600),
  suitableCategories: list('Creator category', 1, 8, 40),
  campaignTypes: list('Campaign type', 1, 8, 80),
  opportunities: list('Opportunity', 1, 6, 160),
  isActive: z.boolean({ required_error: 'Choose whether to show this industry' }),
});

export const caseStudySchema = z.object({
  title: text('Title', 5, 120),
  brandName: text('Brand', 2, 100),
  industryId: z.preprocess(emptyToUndefined, recordId('Industry').optional()),
  goal: optionalText('Campaign goal', 600),
  overview: text('Overview', 20, 1500),
  challenge: text('The Challenge', 20, 2000),
  strategy: text('The Strategy', 20, 2000),
  creatorSelection: text('Creator Selection', 20, 2000),
  execution: text('Execution', 20, 2000),
  outcome: text('Outcome', 20, 2000),
  creatorCategories: list('Creator category', 0, 6, 40).default([]),
  deliverables: list('Deliverable', 0, 10, 100).default([]),
  verifiedResults: z
    .array(z.object({ label: text('Result label', 2, 80), value: text('Result value', 1, 80) }))
    .max(8, 'Add up to 8 results')
    .default([]),
  seoTitle: optionalText('SEO title', 70),
  seoDescription: optionalText('SEO description', 170),
});

export const caseStudyListQuery = z.object({
  status: z.preprocess(emptyToUndefined, z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional()),
  page: z.preprocess(
    (value) => (value === undefined || value === '' ? undefined : value),
    z.coerce.number().int().min(1).max(10000).default(1),
  ),
});

export const casePublishSchema = z.object({ publish: z.boolean() });
export const imageAltSchema = z.object({ altText: text('Image description', 3, 150) });

export type ServiceInput = z.infer<typeof serviceSchema>;
export type IndustryInput = z.infer<typeof industrySchema>;
export type CaseStudyInput = z.infer<typeof caseStudySchema>;