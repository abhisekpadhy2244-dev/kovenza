import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  app,
  applicationFields,
  emailFor,
  enquiryBody,
  finish,
  ORIGIN,
  postApplication,
  postEnquiry,
  prisma,
  run,
  seedIds,
} from './helpers';

let ids: Awaited<ReturnType<typeof seedIds>>;

beforeAll(async () => {
  ids = await seedIds();
});
afterAll(finish);

describe('form options', () => {
  it('lists active services, industries and categories', async () => {
    const res = await request(app).get('/api/public/form-options');
    expect(res.status).toBe(200);
    expect(res.body.services).toHaveLength(8);
    expect(res.body.industries).toHaveLength(10);
    expect(res.body.categories).toHaveLength(13);
    expect(res.body.timelines.length).toBeGreaterThan(0);
  });
});

describe('brand enquiry', () => {
  it('saves a valid enquiry with an ID, consent and a hashed IP', async () => {
    const body = enquiryBody(ids);
    const res = await postEnquiry(body);
    expect(res.status).toBe(201);
    expect(res.body.enquiryCode).toMatch(/^ENQ-\d{4}-[A-HJ-NP-Z2-9]{6}$/);

    const saved = await prisma.brandEnquiry.findUnique({ where: { enquiryCode: res.body.enquiryCode } });
    expect(saved?.status).toBe('NEW');
    expect(saved?.consentPrivacy).toBe(true);
    expect(saved?.website).toBe('https://example.com/');
    expect(saved?.ipHash).toMatch(/^[a-f0-9]{64}$/);

    const log = await prisma.activityLog.findFirst({ where: { action: 'enquiry.created', entityId: saved?.id } });
    expect(log).not.toBeNull();
  });

  it('treats the budget as optional', async () => {
    const res = await postEnquiry(enquiryBody(ids));
    const saved = await prisma.brandEnquiry.findUnique({ where: { enquiryCode: res.body.enquiryCode } });
    expect(saved?.budgetRange).toBeNull();
  });

  it('strips HTML from free text', async () => {
    const res = await postEnquiry(enquiryBody(ids, { objective: '<b>Hello</b> we want creators for a launch' }));
    const saved = await prisma.brandEnquiry.findUnique({ where: { enquiryCode: res.body.enquiryCode } });
    expect(saved?.objective).toBe('Hello we want creators for a launch');
  });

  it('returns field errors for invalid data', async () => {
    const res = await postEnquiry({ fullName: 'A', businessEmail: 'not-an-email', consentPrivacy: false });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.businessEmail).toBeDefined();
    expect(res.body.error.details.consentPrivacy).toBeDefined();
  });

  it('rejects an unknown industry or service', async () => {
    const res = await postEnquiry(enquiryBody(ids, { industryId: 'does-not-exist' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details.industryId).toBeDefined();
  });

  it('pretends to succeed for bots that fill the hidden field, and saves nothing', async () => {
    const email = emailFor('bot-enquiry');
    const res = await postEnquiry(enquiryBody(ids, { businessEmail: email, hp: 'gotcha' }));
    expect(res.status).toBe(201);
    expect(res.body.enquiryCode).toBeDefined();
    expect(await prisma.brandEnquiry.count({ where: { businessEmail: email } })).toBe(0);
  });

  it('limits repeated enquiries from one email address', async () => {
    const email = emailFor('spammy');
    for (let i = 0; i < 5; i += 1) {
      const ok = await postEnquiry(enquiryBody(ids, { businessEmail: email }));
      expect(ok.status).toBe(201);
    }
    const blocked = await postEnquiry(enquiryBody(ids, { businessEmail: email }));
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('creator application', () => {
  const pdf = { data: Buffer.from('%PDF-1.4\n% test media kit\n'), name: 'kit.pdf', type: 'application/pdf' };

  it('saves a valid application as SUBMITTED', async () => {
    const email = emailFor('apply-ok');
    const res = await postApplication(applicationFields(ids.categoryId, `Applicant ${run}`, email));
    expect(res.status).toBe(201);
    expect(res.body.applicationCode).toMatch(/^APP-\d{4}-[A-HJ-NP-Z2-9]{6}$/);

    const saved = await prisma.creatorApplication.findUnique({ where: { applicationCode: res.body.applicationCode } });
    expect(saved?.status).toBe('SUBMITTED');
    expect(saved?.languages).toEqual(['English', 'Hindi']);
    expect(saved?.audienceSize).toBe(25000);
    expect(saved?.ageConfirmed).toBe(true);
    expect(saved?.consentPrivacy).toBe(true);
  });

  it('needs at least one social profile', async () => {
    const fields = applicationFields(ids.categoryId, 'No Social', emailFor('apply-nosocial'));
    delete fields.instagram;
    const res = await postApplication(fields);
    expect(res.status).toBe(400);
    expect(res.body.error.details.instagram).toBeDefined();
  });

  it('needs eligibility and privacy confirmation', async () => {
    const fields = applicationFields(ids.categoryId, 'No Consent', emailFor('apply-noconsent'));
    delete fields.consentPrivacy;
    delete fields.ageConfirmed;
    const res = await postApplication(fields);
    expect(res.status).toBe(400);
    expect(res.body.error.details.consentPrivacy).toBeDefined();
    expect(res.body.error.details.ageConfirmed).toBeDefined();
  });

  it('refuses a file whose content is not really a PDF', async () => {
    const email = emailFor('apply-fakepdf');
    const res = await postApplication(applicationFields(ids.categoryId, 'Fake Pdf', email), {
      data: Buffer.from('this is plain text pretending to be a pdf'),
      name: 'kit.pdf',
      type: 'application/pdf',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_FILE_CONTENT');
    expect(await prisma.creatorApplication.count({ where: { email } })).toBe(0);
  });

  it('refuses a file type that is not allowed', async () => {
    const res = await postApplication(applicationFields(ids.categoryId, 'Wrong Type', emailFor('apply-png')), {
      data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0]),
      name: 'kit.png',
      type: 'image/png',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_FILE_TYPE');
  });

  it('saves nothing when storage is not configured and a file is sent', async () => {
    const email = emailFor('apply-nostorage');
    const res = await postApplication(applicationFields(ids.categoryId, 'No Storage', email), pdf);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('STORAGE_UNAVAILABLE');
    expect(await prisma.creatorApplication.count({ where: { email } })).toBe(0);
  });

  it('ignores bots that fill the hidden field', async () => {
    const email = emailFor('apply-bot');
    const res = await postApplication({ ...applicationFields(ids.categoryId, 'Bot', email), hp: 'gotcha' });
    expect(res.status).toBe(201);
    expect(await prisma.creatorApplication.count({ where: { email } })).toBe(0);
  });

  it('limits repeated applications from one email address', async () => {
    const email = emailFor('apply-many');
    for (let i = 0; i < 3; i += 1) {
      const ok = await postApplication(applicationFields(ids.categoryId, `Many ${i}`, email));
      expect(ok.status).toBe(201);
    }
    const blocked = await postApplication(applicationFields(ids.categoryId, 'Many 4', email));
    expect(blocked.status).toBe(429);
  });

  it('refuses requests from other origins', async () => {
    const res = await request(app)
      .post('/api/public/brand-enquiries')
      .set('Origin', 'https://evil.example')
      .send(enquiryBody(ids));
    expect(res.status).toBe(403);
    void ORIGIN;
  });
});