import { z } from 'zod';
import { stripHtml } from '../utils/sanitize';
import { isHttpsUrl } from '../utils/url';

const plain = (label: string, max: number) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .transform(stripHtml)
    .pipe(z.string().max(max, `${label} must be at most ${max} characters`));

const required = (label: string, min: number, max: number) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .transform(stripHtml)
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} characters`)
        .max(max, `${label} must be at most ${max} characters`),
    );

const httpsLink = z
  .string({ required_error: 'Link is required', invalid_type_error: 'Link must be text' })
  .trim()
  .max(300, 'Link is too long')
  .refine((value) => value === '' || isHttpsUrl(value), 'Enter a full link starting with https://');

const bannerHref = z
  .string({ required_error: 'Link is required', invalid_type_error: 'Link must be text' })
  .trim()
  .max(300, 'Link is too long')
  .refine(
    (value) => value === '' || /^\/(?!\/)[\w\-./#?=&]*$/.test(value) || isHttpsUrl(value),
    'Enter a page path like /services, or a full link starting with https://',
  );

const emailOrEmpty = z
  .string({ required_error: 'Email is required', invalid_type_error: 'Email must be text' })
  .trim()
  .toLowerCase()
  .max(254, 'Email is too long')
  .refine((value) => value === '' || z.string().email().safeParse(value).success, 'Enter a valid email address');

const whatsappNumber = z
  .string({ required_error: 'Number is required', invalid_type_error: 'Number must be text' })
  .trim()
  .refine((value) => value === '' || /^\d{8,15}$/.test(value), 'Digits only, with country code, 8 to 15 digits');

export const CONTENT_KEYS = [
  'home.hero',
  'home.intro',
  'home.cta',
  'about.story',
  'site.banner',
  'site.contact',
  'site.social',
] as const;

export type ContentKey = (typeof CONTENT_KEYS)[number];

export const isContentKey = (value: string): value is ContentKey =>
  (CONTENT_KEYS as readonly string[]).includes(value);

interface ContentDef {
  schema: z.ZodTypeAny;
  defaults: Record<string, unknown>;
}

export const CONTENT_DEFS: Record<ContentKey, ContentDef> = {
  'home.hero': {
    schema: z.object({ description: required('Hero description', 20, 300) }),
    defaults: {
      description:
        'We connect ambitious brands with influential creators to build meaningful collaborations, impactful campaigns, and lasting digital connections.',
    },
  },
  'home.intro': {
    schema: z.object({
      paragraph1: required('First paragraph', 20, 600),
      paragraph2: required('Second paragraph', 20, 600),
    }),
    defaults: {
      paragraph1:
        'KOVÉNZA connects brands with creators, influencers, content producers and digital communities to develop meaningful marketing collaborations and campaigns.',
      paragraph2:
        'Brands tell us what they want to achieve. We help find the right voices, shape the partnership and coordinate the work, so the result feels relevant to the audience it is made for.',
    },
  },
  'home.cta': {
    schema: z.object({ description: required('Call to action text', 10, 300) }),
    defaults: {
      description: 'Tell us what your brand wants to achieve, or apply to be part of our creator network.',
    },
  },
  'about.story': {
    schema: z.object({ body: plain('Our Story', 4000) }),
    defaults: { body: '' },
  },
  'site.banner': {
    schema: z
      .object({
        enabled: z.boolean({ required_error: 'Choose whether to show the banner' }),
        text: plain('Banner text', 160),
        linkLabel: plain('Link label', 40),
        linkHref: bannerHref,
      })
      .superRefine((value, ctx) => {
        if (value.enabled && !value.text) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['text'], message: 'Write the banner text' });
        }
        if (value.linkHref && !value.linkLabel) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['linkLabel'], message: 'Add a label for the link' });
        }
        if (value.linkLabel && !value.linkHref) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['linkHref'], message: 'Add the link address' });
        }
      }),
    defaults: { enabled: false, text: '', linkLabel: '', linkHref: '' },
  },
  'site.contact': {
    schema: z.object({
      email: emailOrEmpty,
      whatsappNumber,
      phone: plain('Phone', 40),
      address: plain('Address', 200),
    }),
    defaults: { email: '', whatsappNumber: '', phone: '', address: '' },
  },
  'site.social': {
    schema: z.object({
      instagram: httpsLink,
      linkedin: httpsLink,
      youtube: httpsLink,
      x: httpsLink,
    }),
    defaults: { instagram: '', linkedin: '', youtube: '', x: '' },
  },
};