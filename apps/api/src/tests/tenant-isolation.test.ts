import request from 'supertest';
import app from '../app';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({
    email,
    password: testPassword,
    tenantSlug,
  });
  return res.body.data.accessToken as string;
};

describe('Tenant isolation', () => {
  it('keeps complaints scoped to the authenticated tenant', async () => {
    const societyA = await createTenantWithUsers('society-a');
    const societyB = await createTenantWithUsers('society-b');

    const tokenA = await loginAs(societyA.resident.email, societyA.tenant.slug);
    const tokenB = await loginAs(societyB.resident.email, societyB.tenant.slug);

    const created = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Society A only complaint',
        description: 'This complaint belongs to society A tenant scope',
        category: 'Security',
        priority: 'HIGH',
      });

    expect(created.status).toBe(201);

    const listA = await request(app)
      .get('/api/complaints')
      .set('Authorization', `Bearer ${tokenA}`);
    const listB = await request(app)
      .get('/api/complaints')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(listA.status).toBe(200);
    expect(listB.status).toBe(200);

    const idsA = (listA.body.data as Array<{ id: string }>).map((c) => c.id);
    const idsB = (listB.body.data as Array<{ id: string }>).map((c) => c.id);

    expect(idsA).toContain(created.body.data.id);
    expect(idsB).not.toContain(created.body.data.id);
  });

  it('prevents cross-tenant complaint status updates', async () => {
    const societyA = await createTenantWithUsers('cross-a');
    const societyB = await createTenantWithUsers('cross-b');

    const tokenA = await loginAs(societyA.resident.email, societyA.tenant.slug);
    const tokenBManager = await loginAs(societyB.manager.email, societyB.tenant.slug);

    const created = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Cross tenant update attempt',
        description: 'Created in society A',
        category: 'Maintenance',
      });

    const update = await request(app)
      .patch(`/api/complaints/${created.body.data.id}/status`)
      .set('Authorization', `Bearer ${tokenBManager}`)
      .send({ status: 'IN_PROGRESS' });

    expect(update.status).toBe(404);
  });
});
