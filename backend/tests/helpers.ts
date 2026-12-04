import request from 'supertest';
import type { RoleKeyName } from '../src/config/permissions';
import { TIMELINES } from '../src/config/formOptions';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { hashPassword } from '../src/utils/password';

export { app, prisma };

export const ORIGIN = 'http://localhost:3000';
export const PASSWORD = 'Test#Password2026!';

/** Unique per test run, so runs never collide and cleanup is exact. */
export const run = Math.random().toString(36).slice(2, 8);
const DOMAIN = `-${run}@kovenza-test.example`;
export const emailFor = (name: string) => `${name}${DOMAIN}`;

let hashed: Promise<string> | null = null;
const passwordHash = () => (hashed ??= hashPassword(PASSWORD));

export async function createUser(
  name: string,
  roleKey: RoleKeyName,
  options: { mustChange?: boolean; status?: 'ACTIVE' | 'SUSPENDED' } = {},
) {
  const role = await prisma.role.findUnique({ where: { key: roleKey } });
  if (!role) throw new Error('Roles are missing. Run: npm run test:setup');
  return prisma.user.create({
    data: {
      email: emailFor(name),
      fullName: `Test ${name}`,
      passwordHash: await passwordHash(),
      roleId: role.id,
      status: options.status ?? 'ACTIVE',
      emailVerifiedAt: new Date(),
      mustChangePassword: options.mustChange ?? false,
    },
  });
}

export type Agent = ReturnType<typeof request.agent>;

/** A browser-like client: keeps cookies and always sends the allowed Origin. */
export function newAgent(): Agent {
  const agent = request.agent(app);
  agent.set('Origin', ORIGIN);
  return agent;
}

export async function loginAs(email: string, password = PASSWORD) {
  const agent = newAgent();
  const res = await agent.post('/api/admin/auth/login').send({ email, password });
  return { agent, res, csrf: (res.body?.csrfToken ?? '') as string };
}

/** Shortcuts for /api/admin calls that add the CSRF token on changes. */
export function adminApi(agent: Agent, csrf: string) {
  return {
    get: (path: string) => agent.get(`/api/admin${path}`),
    post: (path: string, body: object = {}) => agent.post(`/api/admin${path}`).set('X-CSRF-Token', csrf).send(body),
    put: (path: string, body: object = {}) => agent.put(`/api/admin${path}`).set('X-CSRF-Token', csrf).send(body),
    patch: (path: string, body: object = {}) => agent.patch(`/api/admin${path}`).set('X-CSRF-Token', csrf).send(body),
  };
}

export async function seedIds() {
  const [industry, service, category] = await Promise.all([
    prisma.industry.findFirstOrThrow({ where: { isActive: true } }),
    prisma.service.findFirstOrThrow({ where: { isActive: true } }),
    prisma.creatorCategory.findFirstOrThrow({ where: { isActive: true } }),
  ]);
  return { industryId: industry.id, serviceId: service.id, categoryId: category.id };
}

export function enquiryBody(ids: { industryId: string; serviceId: string }, over: Record<string, unknown> = {}) {
  return {
    fullName: 'Test Person',
    businessEmail: emailFor(`enq-${Math.random().toString(36).slice(2, 7)}`),
    companyName: `Test Co ${run}`,
    country: 'India',
    phone: '+919876543210',
    website: 'example.com',
    industryId: ids.industryId,
    serviceId: ids.serviceId,
    objective: 'We want to launch a new product with creators.',
    timeline: TIMELINES[0],
    consentPrivacy: true,
    turnstileToken: 'test',
    ...over,
  };
}

export const postEnquiry = (body: object) =>
  request(app).post('/api/public/brand-enquiries').set('Origin', ORIGIN).send(body);

export function applicationFields(
  categoryId: string,
  fullName: string,
  email: string,
): Record<string, string | string[]> {
  return {
    fullName,
    email,
    phone: '+919876543210',
    country: 'India',
    city: 'Bhubaneswar',
    ageConfirmed: 'true',
    instagram: '@test.creator',
    categoryId,
    audienceSize: '25000',
    languages: ['English', 'Hindi'],
    biography: 'I share travel stories from across eastern India.',
    collaborationInterests: 'Travel and hospitality campaigns.',
    consentPrivacy: 'true',
    turnstileToken: 'test',
  };
}

export function postApplication(
  fields: Record<string, string | string[]>,
  file?: { data: Buffer; name: string; type: string },
) {
  const req = request(app).post('/api/public/creator-applications').set('Origin', ORIGIN);
  for (const [key, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) req.field(key, item);
  }
  if (file) req.attach('mediaKit', file.data, { filename: file.name, contentType: file.type });
  return req;
}

/** Removes everything this run created. */
export async function cleanup() {
  const users = await prisma.user.findMany({ where: { email: { endsWith: DOMAIN } }, select: { id: true } });
  const ids = users.map((user) => user.id);
  await prisma.adminNote.deleteMany({ where: { authorId: { in: ids } } });
  await prisma.creatorProfile.deleteMany({ where: { application: { email: { endsWith: DOMAIN } } } });
  await prisma.creatorApplication.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  await prisma.brandEnquiry.deleteMany({ where: { businessEmail: { endsWith: DOMAIN } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}

export async function finish() {
  await cleanup();
  await prisma.$disconnect();
}