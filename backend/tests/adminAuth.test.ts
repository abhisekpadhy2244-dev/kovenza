import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app, createUser, emailFor, finish, loginAs, newAgent, ORIGIN, PASSWORD, prisma } from './helpers';

const NEW_PASSWORD = 'Brand#NewPass2026!';

beforeAll(async () => {
  await createUser('auth-admin', 'ADMIN');
  await createUser('auth-creator', 'CREATOR');
  await createUser('auth-lock', 'ADMIN');
  await createUser('auth-suspended', 'ADMIN', { status: 'SUSPENDED' });
  await createUser('auth-mustchange', 'ADMIN', { mustChange: true });
});
afterAll(finish);

const sessionCookie = (res: request.Response): string | undefined =>
  (res.headers['set-cookie'] as unknown as string[] | undefined)?.find((cookie) => cookie.startsWith('kv_session='));

describe('admin sign-in', () => {
  it('has no access without a session', async () => {
    const res = await request(app).get('/api/admin/auth/me');
    expect(res.status).toBe(401);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrong = await newAgent().post('/api/admin/auth/login').send({ email: emailFor('auth-admin'), password: 'Wrong#Pass12345' });
    const unknown = await newAgent().post('/api/admin/auth/login').send({ email: emailFor('nobody'), password: 'Wrong#Pass12345' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('does not let creator accounts use the admin sign-in', async () => {
    const res = await newAgent().post('/api/admin/auth/login').send({ email: emailFor('auth-creator'), password: PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('does not let suspended accounts in', async () => {
    const res = await newAgent().post('/api/admin/auth/login').send({ email: emailFor('auth-suspended'), password: PASSWORD });
    expect(res.status).toBe(401);
  });

  it('signs in with the right password and sets a secure cookie', async () => {
    const { res } = await loginAs(emailFor('auth-admin'));
    expect(res.status).toBe(200);
    expect(typeof res.body.csrfToken).toBe('string');
    expect(res.body.user.roleKey).toBe('ADMIN');
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');

    const cookie = sessionCookie(res) ?? '';
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
  });

  it('stores only a hash of the session token', async () => {
    const { res } = await loginAs(emailFor('auth-admin'));
    const token = (sessionCookie(res) ?? '').split(';')[0].split('=')[1];
    expect(token.length).toBeGreaterThan(30);
    expect(await prisma.session.findFirst({ where: { tokenHash: token } })).toBeNull();
  });

  it('reports who is signed in', async () => {
    const { agent } = await loginAs(emailFor('auth-admin'));
    const me = await agent.get('/api/admin/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(emailFor('auth-admin'));
    expect(me.body.user.permissions).toContain('creators:read');
  });
});

describe('CSRF and sign-out', () => {
  it('needs the CSRF token to sign out', async () => {
    const { agent, csrf } = await loginAs(emailFor('auth-admin'));

    const missing = await agent.post('/api/admin/auth/logout').send({});
    expect(missing.status).toBe(403);
    expect(missing.body.error.code).toBe('CSRF_TOKEN');

    const wrong = await agent.post('/api/admin/auth/logout').set('X-CSRF-Token', 'wrong-token-value').send({});
    expect(wrong.status).toBe(403);

    const ok = await agent.post('/api/admin/auth/logout').set('X-CSRF-Token', csrf).send({});
    expect(ok.status).toBe(200);

    const after = await agent.get('/api/admin/auth/me');
    expect(after.status).toBe(401);
  });

  it('refuses a session cookie sent without an allowed origin', async () => {
    const { res } = await loginAs(emailFor('auth-admin'));
    const token = (sessionCookie(res) ?? '').split(';')[0].split('=')[1];
    const forged = await request(app).post('/api/admin/auth/logout').set('Cookie', `kv_session=${token}`).send({});
    expect(forged.status).toBe(403);
    expect(forged.body.error.code).toBe('CSRF_ORIGIN');
  });

  it('refuses a session cookie sent from another website', async () => {
    const { res } = await loginAs(emailFor('auth-admin'));
    const token = (sessionCookie(res) ?? '').split(';')[0].split('=')[1];
    const forged = await request(app)
      .post('/api/admin/auth/logout')
      .set('Cookie', `kv_session=${token}`)
      .set('Origin', 'https://evil.example')
      .send({});
    expect(forged.status).toBe(403);
  });
});

describe('lockout', () => {
  it('locks the account after 5 wrong passwords, even for the right one', async () => {
    const email = emailFor('auth-lock');
    for (let i = 0; i < 5; i += 1) {
      const res = await newAgent().post('/api/admin/auth/login').send({ email, password: 'Wrong#Pass12345' });
      expect(res.status).toBe(401);
    }
    const locked = await newAgent().post('/api/admin/auth/login').send({ email, password: PASSWORD });
    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe('ACCOUNT_LOCKED');
  });
});

describe('forced password change', () => {
  it('blocks everything except the password change until it is done', async () => {
    const email = emailFor('auth-mustchange');
    const first = await loginAs(email);
    expect(first.res.status).toBe(200);
    expect(first.res.body.user.mustChangePassword).toBe(true);

    // A second device, to prove other sessions are signed out after the change.
    const second = await loginAs(email);

    expect((await first.agent.get('/api/admin/auth/me')).status).toBe(200);
    const blocked = await first.agent.get('/api/admin/overview');
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('PASSWORD_CHANGE_REQUIRED');

    const change = (body: object) =>
      first.agent.post('/api/admin/auth/change-password').set('X-CSRF-Token', first.csrf).send(body);

    const wrongCurrent = await change({ currentPassword: 'Wrong#Pass12345', newPassword: NEW_PASSWORD });
    expect(wrongCurrent.status).toBe(400);
    expect(wrongCurrent.body.error.details.currentPassword).toBeDefined();

    const weak = await change({ currentPassword: PASSWORD, newPassword: 'weak' });
    expect(weak.status).toBe(400);
    expect(weak.body.error.details.newPassword).toBeDefined();

    const same = await change({ currentPassword: PASSWORD, newPassword: PASSWORD });
    expect(same.status).toBe(400);

    const done = await change({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
    expect(done.status).toBe(200);

    expect((await first.agent.get('/api/admin/overview')).status).toBe(200);
    expect((await second.agent.get('/api/admin/auth/me')).status).toBe(401);

    const oldLogin = await newAgent().post('/api/admin/auth/login').send({ email, password: PASSWORD });
    expect(oldLogin.status).toBe(401);
    const newLogin = await newAgent().post('/api/admin/auth/login').send({ email, password: NEW_PASSWORD });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.user.mustChangePassword).toBe(false);
  });
});

describe('activity log', () => {
  it('records sign-ins and failures without raw IP addresses', async () => {
    await loginAs(emailFor('auth-admin'));
    await newAgent().post('/api/admin/auth/login').send({ email: emailFor('auth-admin'), password: 'Wrong#Pass12345' });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: emailFor('auth-admin') } });
    const logs = await prisma.activityLog.findMany({ where: { actorId: user.id } });
    const actions = logs.map((log) => log.action);
    expect(actions).toContain('admin.login');
    expect(actions).toContain('admin.login_failed');
    for (const log of logs) {
      if (log.ipHash) expect(log.ipHash).toMatch(/^[a-f0-9]{64}$/);
    }
    void ORIGIN;
  });
});