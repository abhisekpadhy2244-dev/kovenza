import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { RoleKeyName } from '../src/config/permissions';
import { adminApi, app, createUser, emailFor, finish, loginAs, type Agent } from './helpers';

type StaffRole = Extract<RoleKeyName, 'SUPER_ADMIN' | 'ADMIN' | 'CAMPAIGN_MANAGER' | 'CONTENT_MANAGER'>;
const ROLES: StaffRole[] = ['SUPER_ADMIN', 'ADMIN', 'CAMPAIGN_MANAGER', 'CONTENT_MANAGER'];

const sessions = {} as Record<StaffRole, { agent: Agent; csrf: string }>;

beforeAll(async () => {
  for (const role of ROLES) {
    const name = `perm-${role.toLowerCase().replace(/_/g, '')}`;
    await createUser(name, role);
    const { agent, csrf } = await loginAs(emailFor(name));
    sessions[role] = { agent, csrf };
  }
});
afterAll(finish);

const READS = [
  '/overview',
  '/creators/applications',
  '/creators/profiles',
  '/enquiries',
  '/enquiries/export',
  '/content',
  '/seo',
  '/services',
  '/industries',
  '/case-studies',
];

const ALLOWED: Record<StaffRole, string[]> = {
  SUPER_ADMIN: READS,
  ADMIN: READS,
  CAMPAIGN_MANAGER: ['/overview', '/creators/applications', '/creators/profiles', '/enquiries', '/enquiries/export'],
  CONTENT_MANAGER: ['/overview', '/content', '/seo', '/services', '/industries', '/case-studies'],
};

describe('no session', () => {
  it.each(READS)('refuses GET %s', async (path) => {
    const res = await request(app).get(`/api/admin${path}`);
    expect(res.status).toBe(401);
  });
});

describe('role permissions (reading)', () => {
  const matrix = ROLES.flatMap((role) =>
    READS.map((path) => [role, path, ALLOWED[role].includes(path) ? 200 : 403] as const),
  );

  it.each(matrix)('%s GET %s -> %i', async (role, path, expected) => {
    const res = await adminApi(sessions[role].agent, sessions[role].csrf).get(path);
    expect(res.status).toBe(expected);
  });
});

describe('role permissions (changing things)', () => {
  it('stops a Campaign Manager from reviewing creators, editing content or case studies', async () => {
    const { agent, csrf } = sessions.CAMPAIGN_MANAGER;
    const api = adminApi(agent, csrf);
    expect((await api.post('/creators/applications/abc/review', { action: 'approve' })).status).toBe(403);
    expect((await api.put('/content/home.hero', { description: 'A long enough hero description here.' })).status).toBe(403);
    expect((await api.post('/case-studies', {})).status).toBe(403);
  });

  it('stops a Content Manager from touching creators and enquiries', async () => {
    const { agent, csrf } = sessions.CONTENT_MANAGER;
    const api = adminApi(agent, csrf);
    expect((await api.patch('/enquiries/abc', { status: 'CLOSED' })).status).toBe(403);
    expect((await api.post('/creators/profiles/abc/publish', { publish: true })).status).toBe(403);
    expect((await api.post('/creators/applications/abc/review', { action: 'approve' })).status).toBe(403);
  });

  it('needs the CSRF token even for a Super Admin', async () => {
    const { agent } = sessions.SUPER_ADMIN;
    const res = await agent.put('/api/admin/content/home.hero').send({ description: 'A long enough hero description here.' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_TOKEN');
  });
});

describe('overview only shows what a role may see', () => {
  it('hides figures a Content Manager is not allowed to see', async () => {
    const { agent, csrf } = sessions.CONTENT_MANAGER;
    const res = await adminApi(agent, csrf).get('/overview');
    expect(res.body.stats.creatorApplications).toBeNull();
    expect(res.body.stats.enquiries).toBeNull();
    expect(res.body.stats.brands).toBeNull();
    expect(res.body.recentActivity).toBeNull();
  });

  it('shows enquiry and creator figures to an Admin', async () => {
    const { agent, csrf } = sessions.ADMIN;
    const res = await adminApi(agent, csrf).get('/overview');
    expect(typeof res.body.stats.enquiries).toBe('number');
    expect(typeof res.body.stats.creatorApplications).toBe('number');
    expect(Array.isArray(res.body.recentActivity)).toBe(true);
  });

  it('gives a Campaign Manager enquiries but no activity log', async () => {
    const { agent, csrf } = sessions.CAMPAIGN_MANAGER;
    const res = await adminApi(agent, csrf).get('/overview');
    expect(typeof res.body.stats.enquiries).toBe('number');
    expect(res.body.recentActivity).toBeNull();
  });
});

describe('content editing', () => {
  it('lets a Content Manager edit and strips HTML', async () => {
    const { agent, csrf } = sessions.CONTENT_MANAGER;
    const res = await adminApi(agent, csrf).put('/content/home.hero', {
      description: '<script>alert(1)</script>Hello creators and brands, this is a hero line.',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe('Hello creators and brands, this is a hero line.');
  });

  it('validates content and rejects unknown blocks', async () => {
    const { agent, csrf } = sessions.CONTENT_MANAGER;
    const api = adminApi(agent, csrf);
    expect((await api.put('/content/home.hero', { description: 'Hi' })).status).toBe(400);
    expect((await api.put('/content/nope', { description: 'A long enough hero description here.' })).status).toBe(404);
    expect(
      (await api.put('/content/site.social', { instagram: 'http://insecure.example', linkedin: '', youtube: '', x: '' })).status,
    ).toBe(400);
  });
});

describe('no secrets in responses', () => {
  it('never returns password hashes', async () => {
    const { agent, csrf } = sessions.CAMPAIGN_MANAGER;
    const res = await adminApi(agent, csrf).get('/enquiries/assignees');
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    expect(JSON.stringify(res.body)).not.toContain('$argon2');
  });
});