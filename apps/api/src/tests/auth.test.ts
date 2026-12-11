import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

describe('Auth API', () => {
  it('registers with valid data', async () => {
    const { tenant } = await createTenantWithUsers('register-ok');

    const res = await request(app).post('/api/auth/register').send({
      email: 'newuser@test.com',
      password: 'ValidPass@123',
      firstName: 'New',
      lastName: 'User',
      tenantSlug: tenant.slug,
      flatNumber: 'B-202',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.userId).toBeDefined();
  });

  it('returns 409 for duplicate email in same tenant', async () => {
    const { tenant, resident } = await createTenantWithUsers('dup-email');

    const res = await request(app).post('/api/auth/register').send({
      email: resident.email,
      password: 'ValidPass@123',
      firstName: 'Dup',
      lastName: 'User',
      tenantSlug: tenant.slug,
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and sets refresh cookie', async () => {
    const { tenant, resident } = await createTenantWithUsers('login-ok');

    const res = await request(app).post('/api/auth/login').send({
      email: resident.email,
      password: testPassword,
      tenantSlug: tenant.slug,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    const setCookie = res.headers['set-cookie'];
    const cookieHeader = Array.isArray(setCookie) ? setCookie.join(';') : setCookie ?? '';
    expect(cookieHeader).toContain('refreshToken=');
  });

  it('returns 401 for wrong password', async () => {
    const { tenant, resident } = await createTenantWithUsers('login-bad');

    const res = await request(app).post('/api/auth/login').send({
      email: resident.email,
      password: 'WrongPass@123',
      tenantSlug: tenant.slug,
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('refreshes access token using refresh cookie', async () => {
    const { tenant, resident } = await createTenantWithUsers('refresh-ok');

    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({
      email: resident.email,
      password: testPassword,
      tenantSlug: tenant.slug,
    });

    const refresh = await agent.post('/api/auth/refresh').send({});

    expect(login.status).toBe(200);
    expect(refresh.status).toBe(200);
    expect(refresh.body.data.accessToken).toBeDefined();
  });

  it('returns 401 for /auth/me with expired token', async () => {
    const { resident } = await createTenantWithUsers('me-expired');

    const expiredToken = jwt.sign(
      {
        id: resident.id,
        email: resident.email,
        role: resident.role,
        tenantId: resident.tenantId,
      },
      process.env.JWT_SECRET || 'your-super-secret-jwt-key-min-32-chars',
      { expiresIn: '-1s' }
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks open registration when inviteOnly is enabled', async () => {
    const { tenant } = await createTenantWithUsers('invite-only-block');
    // Enable invite-only mode
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { settings: { inviteOnly: true } },
    });

    const res = await request(app).post('/api/auth/register').send({
      email: 'newuser@test.com',
      password: 'ValidPass@123',
      firstName: 'New',
      lastName: 'User',
      tenantSlug: tenant.slug,
    });

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('invitation');
  });

  it('allows registration with valid invite token when inviteOnly is enabled', async () => {
    const { tenant, manager } = await createTenantWithUsers('invite-only-allow');
    // Enable invite-only mode
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { settings: { inviteOnly: true } },
    });

    // Create an invite
    const invite = await prisma.invite.create({
      data: {
        email: 'invited@test.com',
        tenantId: tenant.id,
        invitedById: manager.id,
        token: 'test-invite-token-123',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const res = await request(app).post('/api/auth/register').send({
      email: 'invited@test.com',
      password: 'ValidPass@123',
      firstName: 'Invited',
      lastName: 'User',
      tenantSlug: tenant.slug,
      inviteToken: invite.token,
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });
});
