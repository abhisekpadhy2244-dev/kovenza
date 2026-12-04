import { describe, expect, it } from 'vitest';
import { TIMELINES } from '../src/config/formOptions';
import { CONTENT_DEFS } from '../src/config/siteContentDefs';
import { safeFileName, sniffMime } from '../src/middleware/upload';
import { generateCode } from '../src/utils/codes';
import { hashPassword, verifyPassword } from '../src/utils/password';
import { stripHtml } from '../src/utils/sanitize';
import { hashIp } from '../src/utils/security';
import { strongPassword } from '../src/validators/auth';
import { brandEnquirySchema } from '../src/validators/brandEnquiry';
import { creatorApplicationSchema } from '../src/validators/creatorApplication';

const pad = (bytes: number[]) => Buffer.concat([Buffer.from(bytes), Buffer.alloc(16)]);

describe('file type detection', () => {
  it('recognises real files by their content', () => {
    expect(sniffMime(pad([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffMime(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(sniffMime(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]))).toBe('image/webp');
    expect(sniffMime(Buffer.from('%PDF-1.4 sample document'))).toBe('application/pdf');
  });

  it('rejects anything else, including renamed programs and tiny files', () => {
    expect(sniffMime(pad([0x4d, 0x5a]))).toBeNull();
    expect(sniffMime(Buffer.from('just some text pretending to be a pdf'))).toBeNull();
    expect(sniffMime(Buffer.from('%PDF-'))).toBeNull();
  });

  it('cleans client-supplied file names', () => {
    expect(safeFileName('../../etc/passwd')).toBe('passwd');
    expect(safeFileName('C:\\temp\\kit.pdf')).toBe('kit.pdf');
    expect(safeFileName('a<b>"c".pdf')).not.toMatch(/[<>"\\/]/);
  });
});

describe('text cleaning', () => {
  it('removes HTML and scripts', () => {
    const cleaned = stripHtml('<script>alert(1)</script>Hello <b>team</b>');
    expect(cleaned).toBe('Hello team');
    expect(cleaned).not.toContain('<');
  });

  it('keeps ordinary characters readable', () => {
    expect(stripHtml('Fish & Chips')).toBe('Fish & Chips');
  });
});

describe('codes, hashing and passwords', () => {
  it('generates readable codes without confusing characters', () => {
    expect(generateCode('ENQ')).toMatch(/^ENQ-\d{4}-[A-HJ-NP-Z2-9]{6}$/);
    expect(generateCode('ENQ')).not.toBe(generateCode('ENQ'));
  });

  it('hashes IPs one way and consistently', () => {
    expect(hashIp(undefined)).toBeNull();
    const a = hashIp('203.0.113.5');
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(a).toBe(hashIp('203.0.113.5'));
    expect(a).not.toContain('203.0.113.5');
  });

  it('hashes passwords with Argon2 and verifies them', async () => {
    const hash = await hashPassword('Correct#Horse2026');
    expect(hash).not.toContain('Correct#Horse2026');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword(hash, 'Correct#Horse2026')).toBe(true);
    expect(await verifyPassword(hash, 'wrong password')).toBe(false);
  });

  it('enforces the strong password rules', () => {
    expect(strongPassword.safeParse('Abhisek@4321').success).toBe(true);
    expect(strongPassword.safeParse('short1!A').success).toBe(false);
    expect(strongPassword.safeParse('alllowercase123!').success).toBe(false);
    expect(strongPassword.safeParse('NoNumbersHere!!').success).toBe(false);
  });
});

describe('brand enquiry validation', () => {
  const valid = {
    fullName: 'Test Person',
    businessEmail: '  Test@Example.COM ',
    companyName: 'Test Co',
    country: 'India',
    phone: '+919876543210',
    website: 'example.com',
    industryId: 'ind1',
    serviceId: 'srv1',
    objective: 'We want to launch a product.',
    timeline: TIMELINES[0],
    consentPrivacy: true,
  };

  it('accepts a complete enquiry and normalises values', () => {
    const result = brandEnquirySchema.parse(valid);
    expect(result.businessEmail).toBe('test@example.com');
    expect(result.website).toBe('https://example.com/');
    expect(result.phone).toBe('+919876543210');
    expect(result.budgetRange).toBeUndefined();
  });

  it('requires everything except the budget', () => {
    for (const key of ['fullName', 'businessEmail', 'companyName', 'country', 'phone', 'website', 'industryId', 'serviceId', 'objective', 'timeline']) {
      const copy: Record<string, unknown> = { ...valid };
      delete copy[key];
      expect(brandEnquirySchema.safeParse(copy).success, key).toBe(false);
    }
  });

  it('rejects bad email, bad phone, short objective and missing consent', () => {
    expect(brandEnquirySchema.safeParse({ ...valid, businessEmail: 'nope' }).success).toBe(false);
    expect(brandEnquirySchema.safeParse({ ...valid, phone: '12345' }).success).toBe(false);
    expect(brandEnquirySchema.safeParse({ ...valid, objective: 'short' }).success).toBe(false);
    expect(brandEnquirySchema.safeParse({ ...valid, consentPrivacy: false }).success).toBe(false);
  });
});

describe('creator application validation', () => {
  const valid = {
    fullName: 'Test Creator',
    email: 'creator@example.com',
    phone: '+919876543210',
    country: 'India',
    city: 'Cuttack',
    ageConfirmed: 'true',
    instagram: '@test.creator',
    categoryId: 'cat1',
    audienceSize: '12,000',
    languages: 'English,Hindi',
    biography: 'I make short travel videos about eastern India.',
    collaborationInterests: 'Travel campaigns',
    consentPrivacy: 'true',
  };

  it('accepts multipart-style string values', () => {
    const result = creatorApplicationSchema.parse(valid);
    expect(result.languages).toEqual(['English', 'Hindi']);
    expect(result.audienceSize).toBe(12000);
    expect(result.ageConfirmed).toBe(true);
  });

  it('needs at least one social profile', () => {
    const { instagram, ...without } = valid;
    void instagram;
    const result = creatorApplicationSchema.safeParse(without);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.flatten().fieldErrors.instagram).toBeDefined();
  });

  it('rejects unsafe social values and missing confirmations', () => {
    expect(creatorApplicationSchema.safeParse({ ...valid, instagram: 'javascript:alert(1)' }).success).toBe(false);
    expect(creatorApplicationSchema.safeParse({ ...valid, ageConfirmed: 'false' }).success).toBe(false);
    expect(creatorApplicationSchema.safeParse({ ...valid, consentPrivacy: 'false' }).success).toBe(false);
  });
});

describe('editable content rules', () => {
  it('only allows safe banner links', () => {
    const schema = CONTENT_DEFS['site.banner'].schema;
    const base = { enabled: true, text: 'Hello', linkLabel: 'Go' };
    expect(schema.safeParse({ ...base, linkHref: '/services' }).success).toBe(true);
    expect(schema.safeParse({ ...base, linkHref: 'https://example.com' }).success).toBe(true);
    expect(schema.safeParse({ ...base, linkHref: 'javascript:alert(1)' }).success).toBe(false);
    expect(schema.safeParse({ ...base, linkHref: '//evil.example' }).success).toBe(false);
  });

  it('needs text when the banner is switched on', () => {
    const schema = CONTENT_DEFS['site.banner'].schema;
    expect(schema.safeParse({ enabled: true, text: '', linkLabel: '', linkHref: '' }).success).toBe(false);
  });

  it('requires https for social links', () => {
    const schema = CONTENT_DEFS['site.social'].schema;
    const base = { instagram: '', linkedin: '', youtube: '', x: '' };
    expect(schema.safeParse({ ...base, instagram: 'https://instagram.com/kovenza' }).success).toBe(true);
    expect(schema.safeParse({ ...base, instagram: 'http://instagram.com/kovenza' }).success).toBe(false);
  });
});