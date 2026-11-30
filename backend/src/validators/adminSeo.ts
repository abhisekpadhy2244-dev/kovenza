import { z } from 'zod';
import { SEO_PAGES } from '../config/seoPages';
import { isHttpsUrl } from '../utils/url';
import { emptyToUndefined, text } from './common';

const knownPaths = SEO_PAGES.map((page) => page.path) as string[];

const pagePath = z
  .string({ required_error: 'Page is required', invalid_type_error: 'Page is required' })
  .trim()
  .refine((value) => knownPaths.includes(value), 'Unknown page');

export const seoSchema = z.object({
  path: pagePath,
  title: text('Title', 5, 70),
  description: text('Description', 20, 170),
  ogImageUrl: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(300, 'Link is too long')
      .refine(isHttpsUrl, 'Enter a full link starting with https://')
      .optional(),
  ),
  noIndex: z.boolean().default(false),
});

export const seoResetQuery = z.object({ path: pagePath });