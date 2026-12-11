import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createSuperAdmin, createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Billing API', () => {
  it('allows manager to generate monthly dues', async () => {
    const { tenant, manager } = await createTenantWithUsers('billing-gen');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/billing/generate-dues')
      .set('Authorization', `Bearer ${token}`)
      .send({ month: 6, year: 2030, amount: 2000 });

    expect(res.status).toBe(201);
    // 1 resident was created by helper
    expect(res.body.data.created).toBe(1);
  });

  it('prevents resident from generating dues', async () => {
    const { tenant, resident } = await createTenantWithUsers('billing-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/billing/generate-dues')
      .set('Authorization', `Bearer ${token}`)
      .send({ month: 6, year: 2030, amount: 2000 });

    expect(res.status).toBe(403);
  });

  it('returns only resident-own payments for RESIDENT role', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('billing-visibility');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    // Generate dues
    await request(app)
      .post('/api/billing/generate-dues')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ month: 7, year: 2030, amount: 1500 });

    const managerHistory = await request(app)
      .get('/api/billing/my')
      .set('Authorization', `Bearer ${managerToken}`);

    const residentHistory = await request(app)
      .get('/api/billing/my')
      .set('Authorization', `Bearer ${residentToken}`);

    expect(managerHistory.status).toBe(200);
    expect(residentHistory.status).toBe(200);

    // Manager sees all tenant payments; resident sees only their own
    const managerIds = (managerHistory.body.data as Array<{ userId: string }>).map((p) => p.userId);
    const residentIds = (residentHistory.body.data as Array<{ userId: string }>).map((p) => p.userId);

    expect(managerIds.length).toBeGreaterThanOrEqual(residentIds.length);
    residentIds.forEach((id) => expect(id).toBe(resident.id));
  });

  it('logs audit entry on dues generation', async () => {
    const { tenant, manager } = await createTenantWithUsers('billing-audit');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/billing/generate-dues')
      .set('Authorization', `Bearer ${token}`)
      .send({ month: 8, year: 2030, amount: 1800 });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'Payment', action: 'GENERATE_DUES' },
    });
    expect(audit).not.toBeNull();
  });

  it('returns revenue stats for manager', async () => {
    const { tenant, manager } = await createTenantWithUsers('billing-stats');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .get('/api/billing/revenue-stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('allows super admin to list and update tenant subscriptions', async () => {
    const { tenant } = await createTenantWithUsers('billing-subscriptions');
    const { tenant: adminTenant, user: superAdmin } = await createSuperAdmin('billing-sub-admin');
    const token = await loginAs(superAdmin.email, adminTenant.slug);

    const list = await request(app)
      .get('/api/billing/subscriptions')
      .set('Authorization', `Bearer ${token}`);

    expect(list.status).toBe(200);
    expect(
      (list.body.data as Array<{ id: string }>).some((item) => item.id === tenant.id)
    ).toBe(true);

    const update = await request(app)
      .patch(`/api/billing/subscriptions/${tenant.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ plan: 'BASIC' });

    expect(update.status).toBe(200);
    expect(update.body.data.plan).toBe('BASIC');
    expect(update.body.data.maxMembers).toBe(150);

    const subscription = await prisma.subscription.findFirst({
      where: { tenantId: tenant.id, plan: 'BASIC', status: 'ACTIVE' },
    });
    expect(subscription).not.toBeNull();
  });

  it('rejects subscription downgrades below active member count', async () => {
    const { tenant } = await createTenantWithUsers('billing-sub-limit');
    const { tenant: adminTenant, user: superAdmin } = await createSuperAdmin('billing-sub-limit-admin');
    const token = await loginAs(superAdmin.email, adminTenant.slug);

    const res = await request(app)
      .patch(`/api/billing/subscriptions/${tenant.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ plan: 'FREE', maxMembers: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('current active members');
  });
});
