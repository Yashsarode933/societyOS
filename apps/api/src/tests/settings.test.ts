import request from 'supertest';
import app from '../app';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Settings API', () => {
  it('allows resident to fetch settings (no role gate on GET)', async () => {
    const { tenant, resident } = await createTenantWithUsers('settings-resident');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .get('/api/settings')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('inviteOnly');
    expect(res.body.data).toHaveProperty('featureFlags');
  });

  it('allows manager to fetch settings', async () => {
    const { tenant, manager } = await createTenantWithUsers('settings-manager');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .get('/api/settings')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('inviteOnly');
    expect(res.body.data).toHaveProperty('featureFlags');
  });

  it('allows manager to update settings', async () => {
    const { tenant, manager } = await createTenantWithUsers('settings-update');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .patch('/api/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ inviteOnly: true });

    expect(res.status).toBe(200);
    expect(res.body.data.inviteOnly).toBe(true);

    // Verify persisted
    const verify = await request(app)
      .get('/api/settings')
      .set('Authorization', `Bearer ${token}`);
    expect(verify.body.data.inviteOnly).toBe(true);
  });

  it('validates inviteOnly is boolean', async () => {
    const { tenant, manager } = await createTenantWithUsers('settings-validation');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .patch('/api/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ inviteOnly: 'not-a-bool' });

    expect(res.status).toBe(400);
  });

  it('blocks resident from updating settings', async () => {
    const { tenant, resident } = await createTenantWithUsers('settings-rbac-update');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .patch('/api/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ inviteOnly: true });

    expect(res.status).toBe(403);
  });
});
