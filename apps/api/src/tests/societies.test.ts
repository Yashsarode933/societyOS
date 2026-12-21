import request from 'supertest';
import app from '../app';
import { createTenantWithUsers, createSuperAdmin, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Societies API', () => {
  it('creates a society (SUPER_ADMIN only)', async () => {
    const { tenant, manager } = await createTenantWithUsers('society-manager-rbac');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/societies')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Manager Society', slug: 'manager-society' });

    expect(res.status).toBe(403);
  });

  it('allows SUPER_ADMIN to create a society', async () => {
    const { tenant: adminTenant, user: superAdmin } = await createSuperAdmin('society-create');
    const token = await loginAs(superAdmin.email, adminTenant.slug);

    const res = await request(app)
      .post('/api/societies')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Green Valley Society', slug: 'green-valley' });

    expect(res.status).toBe(201);
    expect(res.body.data.slug).toBe('green-valley');
  });

  it('lists societies for SUPER_ADMIN', async () => {
    const { tenant: adminTenant, user: superAdmin } = await createSuperAdmin('society-list');
    const token = await loginAs(superAdmin.email, adminTenant.slug);

    const res = await request(app)
      .get('/api/societies?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toBeDefined();
  });

  it('exposes society by slug without auth (public read)', async () => {
    const { tenant } = await createTenantWithUsers('society-public');

    const res = await request(app).get(`/api/societies/${tenant.slug}`);

    expect(res.status).toBe(200);
    expect(res.body.data.slug).toBe(tenant.slug);
  });

  it('returns 404 for unknown slug', async () => {
    const res = await request(app).get('/api/societies/does-not-exist-xyz');
    expect(res.status).toBe(404);
  });

  it('validates society creation payload', async () => {
    const { tenant: adminTenant, user: superAdmin } = await createSuperAdmin('society-validation');
    const token = await loginAs(superAdmin.email, adminTenant.slug);

    const res = await request(app)
      .post('/api/societies')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'x' });

    expect(res.status).toBe(400);
  });
});
