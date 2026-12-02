import { z } from 'zod';
import { emptyToUndefined } from './common';

const optional = (max: number) => z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

export const PLATFORMS = ['INSTAGRAM', 'YOUTUBE', 'TIKTOK', 'FACEBOOK', 'X', 'LINKEDIN', 'SNAPCHAT', 'OTHER'] as const;
export const AUDIENCE_RANGES = ['under-10k', '10k-50k', '50k-100k', '100k-500k', '500k-plus'] as const;

export const creatorListQuery = z.object({
  q: optional(100),
  category: optional(80),
  country: optional(80),
  language: optional(40),
  niche: optional(40),
  platform: z.preprocess(emptyToUndefined, z.enum(PLATFORMS).optional()),
  audience: z.preprocess(emptyToUndefined, z.enum(AUDIENCE_RANGES).optional()),
  page: z.preprocess(
    (value) => (value === undefined || value === '' ? undefined : value),
    z.coerce.number().int().min(1).max(10000).default(1),
  ),
});

export const creatorSlugParam = z.string().trim().min(1).max(80);

export type CreatorListQuery = z.infer<typeof creatorListQuery>;