import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  adminApi,
  app,
  applicationFields,
  createUser,
  emailFor,
  finish,
  loginAs,
  postApplication,
  prisma,
  run,
  seedIds,
  type Agent,
} from './helpers';

const name = `Tester ${run}`;
let api: ReturnType<typeof adminApi>;
let agent: Agent;
let csrf = '';
let applicationId = '';
let profileId = '';
let slug = '';

const publicList = (extra = '') => request(app).get(`/api/public/creators?q=${run}${extra}`);

beforeAll(async () => {
  const ids = await seedIds();
  await createUser('flow-admin', 'ADMIN');
  ({ agent, csrf } = await loginAs(emailFor('flow-admin')));
  api = adminApi(agent, csrf);

  const res = await postApplication({
    ...applicationFields(ids.categoryId, name, emailFor('flow-creator')),
    instagram: '@tester.handle',
  });
  expect(res.status).toBe(201);
  const saved = await prisma.creatorApplication.findUniqueOrThrow({ where: { applicationCode: res.body.applicationCode } });
  applicationId = saved.id;
});
afterAll(finish);

describe('reviewing an application', () => {
  it('shows the application to staff', async () => {
    const res = await api.get(`/creators/applications/${applicationId}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('SUBMITTED');
    expect(res.body.mediaKit).toBeNull();
  });

  it('needs a message to request more information', async () => {
    const missing = await api.post(`/creators/applications/${applicationId}/review`, { action: 'request_info' });
    expect(missing.status).toBe(400);
    const ok = await api.post(`/creators/applications/${applicationId}/review`, {
      action: 'request_info',
      message: 'Please share a link to your best video.',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe('INFO_REQUESTED');
  });

  it('approves into an unpublished draft profile', async () => {
    const res = await api.post(`/creators/applications/${applicationId}/review`, { action: 'approve' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('APPROVED');

    const profile = await prisma.creatorProfile.findUniqueOrThrow({
      where: { applicationId },
      include: { socialAccounts: true },
    });
    profileId = profile.id;
    slug = profile.slug;
    expect(profile.status).toBe('APPROVED');
    expect(profile.isPublished).toBe(false);
    expect(profile.shortIntro).toBe('');
    expect(profile.socialAccounts).toHaveLength(1);
    expect(profile.socialAccounts[0].url).toBe('https://www.instagram.com/tester.handle');
  });

  it('keeps decisions final', async () => {
    const again = await api.post(`/creators/applications/${applicationId}/review`, { action: 'reject' });
    expect(again.status).toBe(409);
  });
});

describe('publishing rules', () => {
  it('is invisible to the public before publishing', async () => {
    expect((await publicList()).body.total).toBe(0);
    expect((await request(app).get(`/api/public/creators/${slug}`)).status).toBe(404);
  });

  it('refuses to publish without a short introduction', async () => {
    const res = await api.post(`/creators/profiles/${profileId}/publish`, { publish: true });
    expect(res.status).toBe(400);
  });

  it('clears the audience tick when the number changes', async () => {
    const res = await api.patch(`/creators/profiles/${profileId}`, {
      shortIntro: 'Travel storyteller sharing journeys across eastern India.',
      audienceSize: 26000,
    });
    expect(res.status).toBe(200);
    const profile = await prisma.creatorProfile.findUniqueOrThrow({ where: { id: profileId } });
    expect(profile.audienceVerified).toBe(false);
  });

  it('publishes and shows exactly the safe public fields', async () => {
    const res = await api.post(`/creators/profiles/${profileId}/publish`, { publish: true });
    expect(res.status).toBe(200);

    const list = await publicList();
    expect(list.body.total).toBe(1);
    const item = list.body.items[0];

    expect(Object.keys(item).sort()).toEqual(
      [
        'audienceSize',
        'category',
        'city',
        'country',
        'displayName',
        'languages',
        'niches',
        'photoAlt',
        'photoUrl',
        'shortIntro',
        'slug',
        'socialAccounts',
      ].sort(),
    );
    expect(Object.keys(item.socialAccounts[0]).sort()).toEqual(['followerCount', 'handle', 'platform', 'url', 'verified']);

    const text = JSON.stringify(list.body);
    expect(text).not.toContain(emailFor('flow-creator'));
    expect(text).not.toContain('+919876543210');
    expect(text).not.toMatch(/APP-\d{4}-/);

    const detail = await request(app).get(`/api/public/creators/${slug}`);
    expect(detail.status).toBe(200);
    expect(detail.body.biography).toContain('travel stories');
    expect(JSON.stringify(detail.body)).not.toContain(emailFor('flow-creator'));
  });

  it('hides unverified audience numbers, and cannot be searched by them', async () => {
    const item = (await publicList()).body.items[0];
    expect(item.audienceSize).toBeNull();
    expect((await publicList('&audience=10k-50k')).body.total).toBe(0);
  });

  it('shows the audience number only once it is verified', async () => {
    const verify = await api.patch(`/creators/profiles/${profileId}`, { audienceVerified: true });
    expect(verify.status).toBe(200);
    expect((await publicList()).body.items[0].audienceSize).toBe(26000);
    expect((await publicList('&audience=10k-50k')).body.total).toBe(1);
    expect((await publicList('&audience=100k-500k')).body.total).toBe(0);
  });

  it('filters by category, country, language and platform', async () => {
    const filters = await request(app).get('/api/public/creators/filters');
    expect(filters.body.countries).toContain('India');
    expect(filters.body.languages).toContain('Hindi');
    expect((await publicList('&country=India&language=Hindi&platform=INSTAGRAM')).body.total).toBe(1);
    expect((await publicList('&country=Italy')).body.total).toBe(0);
  });

  it('keeps follower counts private until a social link is verified', async () => {
    const social = await prisma.socialAccount.findFirstOrThrow({ where: { profileId } });
    await prisma.socialAccount.update({ where: { id: social.id }, data: { followerCount: 4321 } });
    expect((await publicList()).body.items[0].socialAccounts[0].followerCount).toBeNull();

    const res = await api.patch(`/creators/profiles/${profileId}/social/${social.id}`, { isVerified: true });
    expect(res.status).toBe(200);
    const shown = (await publicList()).body.items[0].socialAccounts[0];
    expect(shown.verified).toBe(true);
    expect(shown.followerCount).toBe(4321);
  });
});

describe('suspending and unpublishing', () => {
  it('removes a suspended profile from the public site at once', async () => {
    const res = await api.post(`/creators/profiles/${profileId}/suspend`, { suspend: true });
    expect(res.status).toBe(200);
    expect((await publicList()).body.total).toBe(0);
    expect((await request(app).get(`/api/public/creators/${slug}`)).status).toBe(404);

    const profile = await prisma.creatorProfile.findUniqueOrThrow({ where: { id: profileId } });
    expect(profile.isPublished).toBe(false);
  });

  it('brings a reinstated profile back unpublished', async () => {
    const res = await api.post(`/creators/profiles/${profileId}/suspend`, { suspend: false });
    expect(res.status).toBe(200);
    const profile = await prisma.creatorProfile.findUniqueOrThrow({ where: { id: profileId } });
    expect(profile.status).toBe('APPROVED');
    expect(profile.isPublished).toBe(false);
    expect((await publicList()).body.total).toBe(0);
  });

  it('can publish and unpublish again', async () => {
    expect((await api.post(`/creators/profiles/${profileId}/publish`, { publish: true })).status).toBe(200);
    expect((await publicList()).body.total).toBe(1);
    expect((await api.post(`/creators/profiles/${profileId}/publish`, { publish: false })).status).toBe(200);
    expect((await publicList()).body.total).toBe(0);
  });
});

describe('rejecting an application', () => {
  it('creates no profile and keeps the creator off the site', async () => {
    const ids = await seedIds();
    const res = await postApplication(applicationFields(ids.categoryId, `Rejected ${run}`, emailFor('flow-rejected')));
    const saved = await prisma.creatorApplication.findUniqueOrThrow({ where: { applicationCode: res.body.applicationCode } });

    const reject = await api.post(`/creators/applications/${saved.id}/review`, { action: 'reject', message: 'Not a fit right now.' });
    expect(reject.status).toBe(200);
    expect(reject.body.status).toBe('REJECTED');
    expect(await prisma.creatorProfile.count({ where: { applicationId: saved.id } })).toBe(0);
    expect((await request(app).get(`/api/public/creators?q=Rejected%20${run}`)).body.total).toBe(0);
  });
});

describe('private notes', () => {
  it('stores notes for staff only', async () => {
    const res = await api.post(`/creators/applications/${applicationId}/notes`, { body: 'Strong travel niche.' });
    expect(res.status).toBe(201);
    const detail = await api.get(`/creators/applications/${applicationId}`);
    expect(detail.body.notes[0].body).toBe('Strong travel niche.');
    expect(JSON.stringify((await publicList()).body)).not.toContain('Strong travel niche');
  });
});