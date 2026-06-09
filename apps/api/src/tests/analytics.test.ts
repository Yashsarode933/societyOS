import request from 'supertest';
import { prisma } from '../config/db';
import app from '../app';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

// Create a SUPER_ADMIN user for platform analytics tests
const createSuperAdmin = async () => {
  const bcrypt = await import('bcryptjs');
  const hash = await bcrypt.hash(testPassword, 12);
  // SUPER_ADMIN exists outside a specific tenant; use a fixed test tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'super-admin-tenant' },
    update: {},
    create: { name: 'Super Admin Tenant', slug: 'super-admin-tenant', status: 'ACTIVE', plan: 'ENTERPRISE' },
  });
  const admin = await prisma.user.upsert({
    where: { email_tenantId: { email: 'superadmin@test.com', tenantId: tenant.id } },
    update: {},
    create: {
      email: 'superadmin@test.com',
      password: hash,
      firstName: 'Super',
      lastName: 'Admin',
      role: 'SUPER_ADMIN',
      tenantId: tenant.id,
      isEmailVerified: true,
    },
  });
  return { tenant, admin };
};

describe('Analytics API', () => {
  it('returns tenant analytics for any authenticated member', async () => {
    const { tenant, resident } = await createTenantWithUsers('analytics-tenant');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .get('/api/analytics')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('totalMembers');
    expect(res.body.data).toHaveProperty('activeComplaints');
  });

  it('blocks unauthenticated requests to /analytics', async () => {
    const res = await request(app).get('/api/analytics');
    expect(res.status).toBe(401);
  });

  it('allows SUPER_ADMIN to access platform analytics', async () => {
    const { tenant, admin } = await createSuperAdmin();
    const token = await loginAs(admin.email, tenant.slug);

    const res = await request(app)
      .get('/api/analytics/super')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('totalTenants');
    expect(res.body.data).toHaveProperty('totalUsers');
  });

  it('blocks non-SUPER_ADMIN from /analytics/super', async () => {
    const { tenant, manager } = await createTenantWithUsers('analytics-rbac');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .get('/api/analytics/super')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });
});
