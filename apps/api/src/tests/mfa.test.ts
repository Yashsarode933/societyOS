import speakeasy from 'speakeasy';
import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import redis from '../config/redis';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({
    email,
    password: testPassword,
    tenantSlug,
  });
  return res.body.data.accessToken as string;
};

const totpForSecret = (secret: string) =>
  speakeasy.totp({ secret, encoding: 'base32' });

describe('MFA API', () => {
  it('requires MFA code after login when enabled', async () => {
    const { tenant, resident } = await createTenantWithUsers('mfa-login');
    const generated = speakeasy.generateSecret();
    const secret = generated.base32 as string;

    await prisma.user.update({
      where: { id: resident.id },
      data: { mfaEnabled: true, mfaSecret: secret },
    });

    const login = await request(app).post('/api/auth/login').send({
      email: resident.email,
      password: testPassword,
      tenantSlug: tenant.slug,
    });

    expect(login.status).toBe(200);
    expect(login.body.data.mfaRequired).toBe(true);
    expect(login.body.data.mfaToken).toBeTruthy();

    const verify = await request(app).post('/api/auth/mfa/verify-login').send({
      mfaToken: login.body.data.mfaToken,
      code: totpForSecret(secret),
    });

    expect(verify.status).toBe(200);
    expect(verify.body.data.user.email).toBe(resident.email);
  });

  it('allows authenticated user to enable and disable MFA', async () => {
    const { tenant, resident } = await createTenantWithUsers('mfa-setup');
    const token = await loginAs(resident.email, tenant.slug);

    const setup = await request(app)
      .post('/api/auth/mfa/setup')
      .set('Authorization', `Bearer ${token}`);

    expect(setup.status).toBe(200);
    expect(setup.body.data.secret).toBeTruthy();

    const secret = setup.body.data.secret as string;
    const confirm = await request(app)
      .post('/api/auth/mfa/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: totpForSecret(secret) });

    expect(confirm.status).toBe(200);
    expect(confirm.body.data.enabled).toBe(true);
    expect(confirm.body.data.backupCodes).toHaveLength(10);

    const regenerate = await request(app)
      .post('/api/auth/mfa/regenerate-backup-codes')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: testPassword, code: totpForSecret(secret) });

    expect(regenerate.status).toBe(200);
    expect(regenerate.body.data.backupCodes).toHaveLength(10);

    const disable = await request(app)
      .post('/api/auth/mfa/disable')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: testPassword, code: totpForSecret(secret) });

    expect(disable.status).toBe(200);
    expect(disable.body.data.enabled).toBe(false);
  });

  afterAll(async () => {
    const keys = await redis.keys('mfa:*');
    if (keys.length > 0) await redis.del(...keys);
  });
});
