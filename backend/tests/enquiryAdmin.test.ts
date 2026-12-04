import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { adminApi, createUser, emailFor, enquiryBody, finish, loginAs, postEnquiry, prisma, run, seedIds } from './helpers';

const company = `Formula Co ${run}`;
let api: ReturnType<typeof adminApi>;
let managerId = '';
let creatorId = '';
let enquiryId = '';
let enquiryCode = '';

beforeAll(async () => {
  const ids = await seedIds();
  const manager = await createUser('enq-manager', 'CAMPAIGN_MANAGER');
  const creator = await createUser('enq-creator', 'CREATOR');
  managerId = manager.id;
  creatorId = creator.id;

  const { agent, csrf } = await loginAs(emailFor('enq-manager'));
  api = adminApi(agent, csrf);

  const res = await postEnquiry(
    enquiryBody(ids, { companyName: company, objective: '=1+1 spreadsheet safety test' }),
  );
  expect(res.status).toBe(201);
  enquiryCode = res.body.enquiryCode;
  const saved = await prisma.brandEnquiry.findUniqueOrThrow({ where: { enquiryCode } });
  enquiryId = saved.id;
});
afterAll(finish);

const q = () => `q=${encodeURIComponent(company)}`;

describe('enquiry list and detail', () => {
  it('lists new enquiries and supports search', async () => {
    const res = await api.get(`/enquiries?${q()}`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.items[0].status).toBe('NEW');
    expect(res.body.items[0].assignedTo).toBeNull();
    expect((await api.get(`/enquiries?q=${enquiryCode}`)).body.total).toBe(1);
  });

  it('shows the full enquiry with no notes yet', async () => {
    const res = await api.get(`/enquiries/${enquiryId}`);
    expect(res.status).toBe(200);
    expect(res.body.companyName).toBe(company);
    expect(res.body.notes).toEqual([]);
  });

  it('returns 404 for an unknown enquiry', async () => {
    expect((await api.get('/enquiries/does-not-exist')).status).toBe(404);
  });
});

describe('managing an enquiry', () => {
  it('only offers staff as assignees', async () => {
    const res = await api.get('/enquiries/assignees');
    const ids = res.body.items.map((item: { id: string }) => item.id);
    expect(ids).toContain(managerId);
    expect(ids).not.toContain(creatorId);
  });

  it('refuses to assign to a non-staff or unknown user', async () => {
    const creator = await api.patch(`/enquiries/${enquiryId}`, { assignedToId: creatorId });
    expect(creator.status).toBe(400);
    expect(creator.body.error.details.assignedToId).toBeDefined();
    expect((await api.patch(`/enquiries/${enquiryId}`, { assignedToId: 'nobody' })).status).toBe(400);
  });

  it('rejects empty updates and unknown statuses', async () => {
    expect((await api.patch(`/enquiries/${enquiryId}`, {})).status).toBe(400);
    expect((await api.patch(`/enquiries/${enquiryId}`, { status: 'MAYBE' })).status).toBe(400);
    expect((await api.patch(`/enquiries/${enquiryId}`, { followUpAt: 'tomorrow' })).status).toBe(400);
  });

  it('updates status, assignee and an overdue follow-up', async () => {
    const past = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const res = await api.patch(`/enquiries/${enquiryId}`, {
      status: 'CONTACTED',
      assignedToId: managerId,
      followUpAt: past,
    });
    expect(res.status).toBe(200);

    const saved = await prisma.brandEnquiry.findUniqueOrThrow({ where: { id: enquiryId } });
    expect(saved.status).toBe('CONTACTED');
    expect(saved.assignedToId).toBe(managerId);
    expect(saved.followUpAt?.toISOString()).toBe(past);

    expect((await api.get(`/enquiries?${q()}&due=true`)).body.total).toBe(1);
    expect((await api.get(`/enquiries?${q()}&assigned=me`)).body.total).toBe(1);
    expect((await api.get(`/enquiries?${q()}&assigned=unassigned`)).body.total).toBe(0);
  });

  it('stops counting a finished enquiry as due', async () => {
    expect((await api.patch(`/enquiries/${enquiryId}`, { status: 'CLOSED' })).status).toBe(200);
    expect((await api.get(`/enquiries?${q()}&due=true`)).body.total).toBe(0);
  });

  it('can clear the follow-up', async () => {
    expect((await api.patch(`/enquiries/${enquiryId}`, { followUpAt: null })).status).toBe(200);
    const saved = await prisma.brandEnquiry.findUniqueOrThrow({ where: { id: enquiryId } });
    expect(saved.followUpAt).toBeNull();
  });

  it('logs the change with before and after values', async () => {
    const log = await prisma.activityLog.findFirst({ where: { action: 'enquiry.updated', entityId: enquiryId } });
    expect(log).not.toBeNull();
    expect(JSON.stringify(log?.metadata)).toContain('CONTACTED');
  });
});

describe('private notes', () => {
  it('adds a note with HTML stripped and the author recorded', async () => {
    const res = await api.post(`/enquiries/${enquiryId}/notes`, { body: '<b>Called</b> the brand, proposal Friday.' });
    expect(res.status).toBe(201);
    const detail = await api.get(`/enquiries/${enquiryId}`);
    expect(detail.body.notes).toHaveLength(1);
    expect(detail.body.notes[0].body).toBe('Called the brand, proposal Friday.');
    expect(detail.body.notes[0].author).toBe('Test enq-manager');
  });

  it('rejects an empty note', async () => {
    expect((await api.post(`/enquiries/${enquiryId}/notes`, { body: '   ' })).status).toBe(400);
  });
});

describe('CSV export', () => {
  it('downloads a CSV that is safe to open in a spreadsheet', async () => {
    const res = await api.get(`/enquiries/export?${q()}`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('attachment');

    const text = res.text;
    expect(text).toContain('Enquiry ID');
    expect(text).toContain(enquiryCode);
    // The objective starts with "=", so it must be neutralised.
    expect(text).toContain(`"'=1+1 spreadsheet safety test"`);
    expect(text).not.toContain('"=1+1');
  });

  it('leaves out private notes and technical fields', async () => {
    const res = await api.get(`/enquiries/export?${q()}`);
    expect(res.text).not.toContain('Called the brand');
    expect(res.text).not.toContain('ipHash');
  });

  it('records the export in the activity log', async () => {
    expect(await prisma.activityLog.count({ where: { action: 'enquiry.exported' } })).toBeGreaterThan(0);
  });
});